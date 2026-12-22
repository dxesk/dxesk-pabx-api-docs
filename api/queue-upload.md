# Queue Number Upload

Upload a CSV of customer numbers and schedule them as a dialler queue. At the time you choose, the
platform starts calling the list and connects the customers who answer to agents waiting in the
queue.

<div class="endpoint"><span class="method">POST</span><span class="path">/queue-uploads</span></div>

| | |
| --- | --- |
| Scope | [`queues:write`](/guide/authentication#getting-a-key) |
| Content-Type | `multipart/form-data` |

## Parts

| Part | Required | Content | Description |
| --- | --- | --- | --- |
| `file` | Yes | CSV file, up to 5 MB | Lead IDs and customer numbers. See [CSV format](#csv-format). |
| `meta` | Yes | JSON | The fields below, with the part's own `Content-Type: application/json`. |

| `meta` field | Required | Type | Description |
| --- | --- | --- | --- |
| `queueId` | Yes | Number | The queue to put the numbers in. |
| `startTime` | Yes | String | When to start dialling, ISO 8601 with the offset. Must not be in the past. |

## CSV format

Two columns, no header row: your lead ID and a customer number.

```csv
1001,0711234567
1001,0771234567
1002,0762000001
```

- Numbers are 10 digits starting with `0`, or 9 digits without it.
- A lead ID can be on several rows, for a lead with more than one number.
- Empty lines are skipped.

If any row is wrong, nothing is uploaded. The error names the first bad line, so you can fix it and
send the file again.

## Request

::: code-group

```bash [cURL]
curl -X POST 'https://pabx.dwesk.cloud/gateway/v1/queue-uploads' \
  -H 'X-API-Key: <YOUR_API_KEY>' \
  -H 'X-Transaction-Id: 3f2b8c1e-6d4a-4f9b-9a7e-2c5d8e1f0a64' \
  -F 'file=@./numbers.csv;type=text/csv' \
  -F 'meta={"queueId": 94638, "startTime": "2026-12-28T09:00:00+05:30"};type=application/json'
```

```ts [TypeScript]
import { randomUUID } from "node:crypto";

const rows = [
  { leadId: "1001", number: "0711234567" },
  { leadId: "1002", number: "0762000001" },
];
const csv = rows.map((r) => `${r.leadId},${r.number}`).join("\n");
const meta = { queueId: 94638, startTime: "2026-12-28T09:00:00+05:30" };

const form = new FormData();
form.set("file", new Blob([csv], { type: "text/csv" }), "numbers.csv");
form.set("meta", new Blob([JSON.stringify(meta)], { type: "application/json" }));

const res = await fetch(`${process.env.DWESK_API_BASE}/queue-uploads`, {
  method: "POST",
  headers: {
    "X-API-Key": process.env.DWESK_API_KEY!,
    "X-Transaction-Id": randomUUID(),
  },
  body: form,
});

if (!res.ok) throw new Error(`queue-uploads ${res.status}: ${await res.text()}`);
```

:::

Don't set the request's own `Content-Type` yourself. `fetch` and cURL add it with the multipart
boundary.

## Success response

`202 Accepted`

```json
{
  "queueId": 94638,
  "startTime": "2026-12-28T09:00:00+05:30",
  "leads": 2,
  "numbers": 3
}
```

| Field | Type | Description |
| --- | --- | --- |
| `queueId` | Number | The queue the numbers went into. |
| `startTime` | String | When dialling starts. |
| `leads` | Number | How many different lead IDs the file had. |
| `numbers` | Number | How many numbers were added. |

If you get no answer, send the same request again with the **same** `X-Transaction-Id`. If the first
one had gone through you get `409 CONFLICT`, and the numbers aren't added twice.

## Error responses

| Status | `code` | Why |
| --- | --- | --- |
| `400` | `VALIDATION_FAILED` | A field, a part or a CSV line is wrong. `fields` says which. |
| `400` | `INVALID_PARAMETER` | The body isn't `multipart/form-data`, or `meta` isn't JSON or has no `application/json` content type. |
| `403` | `INSUFFICIENT_SCOPE` | The key doesn't have `queues:write`. |
| `409` | `CONFLICT` | This `X-Transaction-Id` was already used for a queue upload. |
| `413` | `FILE_TOO_LARGE` | The file is over 5 MB. Split it. |

[Error Codes](/reference/errors) has the errors every endpoint can return.

```json
{
  "code": "VALIDATION_FAILED",
  "message": "Some fields are not valid",
  "transactionId": "3f2b8c1e-6d4a-4f9b-9a7e-2c5d8e1f0a64",
  "fields": { "file": "line 3: number must be 9 digits, or 10 starting with 0" }
}
```

## How the queue dials

Your agents set the pace. They call into the queue, log in and wait on hold, which happens outside
this API.

The platform dials as many numbers as there are agents waiting. With three agents in the queue, it
calls three numbers from your list. When two of those calls end, it dials two more. If nobody is
logged in at the start time, nothing is dialled until someone is.

When a customer answers, the platform reserves a free agent and connects them. If no agent is free
at that moment, the customer hears the queue's busy prompt while the platform tries again, up to the
queue's maximum waiting time.

## Following the calls

Each call sends up to two webhooks:

1. [Pre-Connect](/webhooks/pre-connect), when the customer has answered and an agent is reserved,
   just before they are connected.
2. [Queue Call End](/webhooks/queue-call-end), with the final status, the duration and the cause
   code.

A call the customer never answers sends only the second.

::: warning The webhooks have their own transaction ID
Each call from the queue gets its own `transactionId`, made by Dwesk. It joins the two webhooks of
one call, and it isn't the `X-Transaction-Id` of your upload. Use `queueId` and `customerCli` to
match a call to your list.
:::
