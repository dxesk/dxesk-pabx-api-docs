# TypeScript Setup

You don't need an SDK. The examples on this site use the `fetch` and `FormData` that come with
Node 18 and later.

## Configuration

```bash
DWESK_API_BASE=https://pabx.dwesk.cloud/gateway/v1
DWESK_API_KEY=dxk_...
```

## A small client

Every endpoint takes the same two headers and returns the same error shape, so one function covers
them all:

```ts
import { randomUUID } from "node:crypto";

export class DweskError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly transactionId: string | null,
    readonly fields: Record<string, string> = {},
    readonly retryAfter: number | null = null,
  ) {
    super(message);
    this.name = "DweskError";
  }
}

interface Options {
  query?: Record<string, string | number | undefined>;
  json?: unknown;
  form?: FormData;
  transactionId?: string;
}

export async function dwesk<T>(
  method: "GET" | "POST" | "DELETE",
  path: string,
  { query = {}, json, form, transactionId = randomUUID() }: Options = {},
): Promise<T> {
  const url = new URL(process.env.DWESK_API_BASE + path);
  for (const [name, value] of Object.entries(query)) {
    if (value !== undefined) url.searchParams.set(name, String(value));
  }

  const res = await fetch(url, {
    method,
    headers: {
      "X-API-Key": process.env.DWESK_API_KEY!,
      "X-Transaction-Id": transactionId,
      ...(json === undefined ? {} : { "Content-Type": "application/json" }),
    },
    body: form ?? (json === undefined ? undefined : JSON.stringify(json)),
  });

  if (!res.ok) {
    const error = await res.json().catch(() => ({}));
    const retryAfter = res.headers.get("Retry-After");
    throw new DweskError(
      res.status,
      error.code ?? "UNKNOWN",
      error.message ?? res.statusText,
      error.transactionId ?? transactionId,
      error.fields,
      retryAfter ? Number(retryAfter) : null,
    );
  }

  return (res.status === 204 ? undefined : await res.json()) as T;
}
```

This is for the endpoints that answer with JSON. For audio and CSV, call `fetch` yourself and read
the body as a file.

## Using it

Read a list. `URLSearchParams` encodes the `+` in the times for you:

```ts
const page = await dwesk<CustomerCallPage>("GET", "/customer-calls", {
  query: {
    customerNumber: "0771234567",
    from: "2026-12-01T00:00:00+05:30",
    to: "2027-01-01T00:00:00+05:30",
  },
});
```

Send JSON:

```ts
const call = await dwesk<ScheduledCall>("POST", "/outbound-calls", {
  transactionId: order.callReference,
  json: {
    type: "CAMPAIGN",
    toNumber: "0771234567",
    startTime: "2026-12-28T11:00:00+05:30",
    serviceId: process.env.DWESK_SERVICE_ID,
    contentId: 40010,
  },
});
```

Upload a file. The file goes in `file`, and everything else as JSON in `meta`:

```ts
function upload(file: Blob, fileName: string, meta: object): FormData {
  const form = new FormData();
  form.set("file", file, fileName);
  form.set("meta", new Blob([JSON.stringify(meta)], { type: "application/json" }));
  return form;
}

const result = await dwesk<QueueUpload>("POST", "/queue-uploads", {
  form: upload(new Blob([csv], { type: "text/csv" }), "numbers.csv", {
    queueId: 94638,
    startTime: "2026-12-28T09:00:00+05:30",
  }),
});
```

::: tip Let FormData set its own Content-Type
Don't add a `Content-Type` header when you send a `FormData`. `fetch` adds it with the multipart
boundary, and your own would break the request.
:::

## Handling errors

```ts
try {
  await dwesk("POST", "/outbound-calls", { transactionId, json: body });
} catch (error) {
  if (!(error instanceof DweskError)) throw error;

  if (error.code === "VALIDATION_FAILED") {
    console.error("fix these fields", error.fields);
  } else if (error.code === "CONFLICT") {
    console.log("already scheduled", transactionId);
  } else if (error.status === 429 || error.status >= 500) {
    scheduleRetry(error.retryAfter ?? 60);
  } else {
    throw error;
  }
}
```

Branch on `code`, never on `message`. Save the transaction ID with your own record before you send
the request, so you can look the call up later. See
[Transaction IDs](/guide/authentication#transaction-ids).

## Types

Copy the interfaces you need from [Types](/reference/types).
