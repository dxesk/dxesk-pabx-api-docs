# Webhooks

Webhooks run in the opposite direction from the REST API. Dwesk makes an HTTP request to
a URL you host. They are the only way to learn a call's outcome, because an API response
tells you a call was scheduled and nothing more.

## Getting set up

Send the Dwesk team one HTTPS URL per event you want, and say how your endpoint checks the
sender. They store it against your company and switch delivery on.

| | |
| --- | --- |
| URL per event | An HTTPS endpoint you control. You can use one URL for every event, or a different one for each. |
| Signing (recommended) | Dwesk gives you a signing secret once, and signs every delivery with it. See [Verifying the sender](#verifying-the-sender). |
| API key or bearer token | Instead of, or as well as, signing: a secret of yours that Dwesk sends in a header on every delivery, `x-api-key` by default, or as `Authorization: Bearer`. |
| Extra headers | Optional fixed headers to send with every delivery. |
| Timeout and retries | Optional. Defaults: 10 seconds to answer, and no retries. |

::: warning URL and key changes are not instant
Moving to a new endpoint, or rotating a secret, means asking Dwesk to update the stored
value. Keep the old endpoint answering `2xx` until the change is confirmed, or you will
lose the events that land in between.
:::

## Delivery

| | |
| --- | --- |
| Method | `POST` |
| Content-Type | `application/json` |
| User-Agent | `Dwesk-Webhooks/1` |
| `X-Dwesk-Timestamp` | Unix time in seconds when the request was signed. Only when signing is on. |
| `X-Dwesk-Signature` | `sha256=` and the hex HMAC of the request. Only when signing is on. |
| Your key | In the header you agreed, when you gave one. |

Each event is sent once per call. A call never produces the same event twice, except when
Dwesk retries a failed delivery.

## Events

| Event | Fires when | ID to match on |
| --- | --- | --- |
| [Incoming Call](/webhooks/incoming-call) | A caller reaches the agent step of your call flow | `callId` |
| [Pre-Connect](/webhooks/pre-connect) | 2 to 6 seconds before the agent is bridged in, on a queue call | `transactionId` |
| [Queue Call End](/webhooks/queue-call-end) | A queue call finishes | `transactionId` |
| [Outbound Call End](/webhooks/outbound-call-end) | A call you scheduled with [`POST /outbound-calls`](/api/outbound-call) finishes | `transactionId` |
| [Connect Agent Call End](/webhooks/connect-agent-call-end) | A call connected to an agent finishes | `callId` |

The [Call Records Feed](/webhooks/call-records-feed) is set up differently. It sends a batch of
call records every 5 minutes instead of one request per call, and its own page explains its
rules.

You receive only the events your company has URLs for.

## Responding

Return any `2xx` status within the timeout. The body is ignored.

| Your answer | What Dwesk does |
| --- | --- |
| `2xx` | Delivered. |
| `400`, `500`, `503`, no answer in time, or no connection | Tries again after the agreed delay, up to the agreed number of retries. |
| Anything else, such as `401`, `404` or `502` | Gives up at once. Fix the endpoint, then ask us to send it again. |

Connect Agent Call End goes out about 5 seconds after the call ends, so the recording is
ready. The other events go out as they happen.
Dwesk keeps a record of every delivery, with your endpoint's answer, for 30 days. Ask your
Dwesk contact when you need to know what happened to one.

::: warning Acknowledge first, process second
If your handler does slow work before answering, such as a database write or a call to your
CRM, it can run past the timeout and you will get the same event again. Return `200` as soon
as the request checks out, then do the work.
:::

```ts
import express from "express";

const app = express();

app.post("/webhooks/dwesk", express.raw({ type: "application/json" }), (req, res) => {
  if (!verify(req)) return res.sendStatus(401);

  res.sendStatus(200);
  queue.push(JSON.parse(req.body.toString("utf8")));
});
```

## Idempotency

A retry can deliver the same event twice. Store events by the ID in the table above, with an
upsert rather than an insert:

```ts
await db.call.upsert({
  where: { transactionId: payload.transactionId },
  create: payload,
  update: payload,
});
```

## Verifying the sender

Your endpoint is public, so anyone can post to it. Check every request before you trust it.

### With signing (recommended)

The signature is an HMAC-SHA256 of the timestamp, a dot, and the raw request body, made with
your signing secret. Check it against the raw bytes, before any JSON parsing, and refuse
requests older than 5 minutes so a copied request can't be sent again later:

```ts
import { createHmac, timingSafeEqual } from "node:crypto";
import type { Request } from "express";

function verify(req: Request): boolean {
  const timestamp = req.header("X-Dwesk-Timestamp") ?? "";
  const signature = req.header("X-Dwesk-Signature") ?? "";
  const age = Math.abs(Date.now() / 1000 - Number(timestamp));
  if (!Number.isFinite(age) || age > 300) return false;

  const expected =
    "sha256=" +
    createHmac("sha256", process.env.DWESK_WEBHOOK_SECRET!)
      .update(`${timestamp}.`)
      .update(req.body as Buffer)
      .digest("hex");

  const a = Buffer.from(expected);
  const b = Buffer.from(signature);
  return a.length === b.length && timingSafeEqual(a, b);
}
```

### With your own key

Compare the header against your copy in constant time:

```ts
import { timingSafeEqual } from "node:crypto";

function verifyKey(header: string | undefined): boolean {
  if (!header) return false;

  const a = Buffer.from(header);
  const b = Buffer.from(process.env.DWESK_WEBHOOK_KEY!);

  return a.length === b.length && timingSafeEqual(a, b);
}
```

A key proves only that the sender knows it. A signature also proves the body was not changed
and that the request is fresh, which is why signing is the recommended option.

## Conditional fields

Some fields appear only for some outcomes. `agentCli`, `callFlowId`, and `recordingUrl`
are absent or empty when a call fails before it reaches an agent, a flow, or recording.

::: danger Do not mark conditional fields as required
Validating `callFlowId`, `agentCli`, and `recordingUrl` as always-required rejects every
`FAILED` call, so failures never reach your system. That is the outcome you most need to
see. Make the three fields optional and branch on `status` instead.

```ts
const schema = z.object({
  companyId: z.string(),
  customerCli: z.string(),
  status: z.enum(["ANSWERED", "FAILED"]),
  callStartTime: z.string(),
  callEndTime: z.string(),
  callFlowId: z.string().optional(),
  agentCli: z.string().optional(),
  recordingUrl: z.string().optional(),
});
```
:::

## Testing locally

Expose a local port with a tunnel, send that URL to the Dwesk team, and log what arrives.
A tunnel URL usually changes each time you restart, so ask for a stable one, or run the
tunnel with a fixed subdomain, rather than requesting an update per session.

```ts
import express from "express";
import { appendFile } from "node:fs/promises";

const app = express();
app.use(express.json());

app.post("/answered", async (req, res) => {
  await appendFile("answered.jsonl", JSON.stringify(req.body) + "\n");
  res.sendStatus(200);
});

app.post("/callend", async (req, res) => {
  await appendFile("call-end.jsonl", JSON.stringify(req.body) + "\n");
  res.sendStatus(200);
});

app.listen(8085);
```

Then make one test call to a number you own and read both files.
