# Connect Agent Call End Webhook

Sent when a call that Connect Agent put through to an agent finishes, about 5 seconds after it ends.
For an answered call it has a link to the recording.

::: warning Answered calls without a recording aren't sent
Dwesk waits for the recording before it sends an answered call. If the call was never recorded, there
is no event for it. To get every call, use [Call Records](/api/call-records).
:::

| | |
| --- | --- |
| Direction | Dwesk → your system |
| Method | `POST` |
| Content-Type | `application/json` |

## Payload

| Field | Type | Description |
| --- | --- | --- |
| `callId` | String | Dwesk's ID for this call, a number sent as text. |
| `callFlowId` | String | The queue the agent call belongs to. Empty string on `FAILED`. |
| `companyId` | String | Your company identifier. |
| `customerCli` | String | The customer's number (caller ID). |
| `agentCli` | String | The agent's number. Empty string when no agent was assigned. |
| `callType` | String | Always the literal `CONNECT_DIAL`. |
| `status` | String | `ANSWERED` or `FAILED`, upper-cased. |
| `callStartTime` | String | `yyyy-MM-dd HH:mm:ss`. Omitted if the platform has no start time. |
| `callEndTime` | String | `yyyy-MM-dd HH:mm:ss`. Omitted if the platform has no end time. |
| `recordingUrl` | String | Link to the recording, for 7 days. Only on `ANSWERED`. See [below](#downloading-the-recording). |

::: warning callFlowId is a queue ID
Despite the name, `callFlowId` holds the ID of the queue the agent call belongs to, not of a call
flow.
:::

### ANSWERED

```json
{
  "callId": "88213",
  "callFlowId": "667",
  "companyId": "1005",
  "customerCli": "771234567",
  "agentCli": "761234567",
  "callType": "CONNECT_DIAL",
  "status": "ANSWERED",
  "callStartTime": "2026-09-17 19:03:55",
  "callEndTime": "2026-09-17 19:09:32",
  "recordingUrl": "https://pabx.dwesk.cloud/gateway/links/recordings/90211?company=1005&expires=1790257177&signature=..."
}
```

### FAILED

```json
{
  "callId": "88214",
  "callFlowId": "",
  "companyId": "1005",
  "customerCli": "771234567",
  "agentCli": "",
  "callType": "CONNECT_DIAL",
  "status": "FAILED",
  "callStartTime": "2026-09-17 08:06:50",
  "callEndTime": "2026-09-17 08:06:55"
}
```

## Conditional validation

::: danger This is the most common integration failure
Three fields are empty or missing on `FAILED` calls. Requiring them
unconditionally rejects every failed call at your boundary, so failures never reach your
system.

| Field | `ANSWERED` | `FAILED` | Why |
| --- | --- | --- | --- |
| `callFlowId` | The queue ID | Empty string | The call never reached a queue's agent. |
| `agentCli` | The agent | The agent who was rung, or an empty string | There may have been no agent. |
| `recordingUrl` | The link | Missing | Nobody talked, so nothing was recorded. |

A schema that requires all three returns a validation error rather than accepting the
payload:

```json
{
  "code": "NS-00115",
  "message": "Key: 'CreateCallRequest.CallFlowID' Error:Field validation for 'CallFlowID' failed on the 'required' tag, Key: 'CreateCallRequest.AgentCli' Error:Field validation for 'AgentCli' failed on the 'required' tag, Key: 'CreateCallRequest.RecordingURL' Error:Field validation for 'RecordingURL' failed on the 'required' tag"
}
```
:::

Validate conditionally on `status` instead:

```ts
import { z } from "zod";

const base = z.object({
  callId: z.string(),
  companyId: z.string(),
  customerCli: z.string(),
  callType: z.string(),
  callStartTime: z.string().optional(),
  callEndTime: z.string().optional(),
});

const schema = z.discriminatedUnion("status", [
  base.extend({
    status: z.literal("ANSWERED"),
    callFlowId: z.string(),
    agentCli: z.string(),
    recordingUrl: z.string().url(),
  }),
  base.extend({
    status: z.literal("FAILED"),
    callFlowId: z.string().optional(),
    agentCli: z.string().optional(),
    recordingUrl: z.string().optional(),
  }),
]);
```

## Handling

```ts
app.post("/webhooks/dwesk/connect-agent-end", async (req, res) => {
  const parsed = schema.safeParse(req.body);

  if (!parsed.success) return res.sendStatus(400);

  res.sendStatus(200);

  await db.call.upsert({
    where: { callId: parsed.data.callId },
    create: parsed.data,
    update: parsed.data,
  });
});
```

::: warning No transactionId on this event
The queue and outbound events have a `transactionId`. This one doesn't, because the customer made the
call and not you. Use `callId` as your key.
:::

## Downloading the recording

`recordingUrl` works on its own for 7 days, with no API key or transaction ID:

```ts
const audio = await fetch(event.recordingUrl);
if (!audio.ok) throw new Error(`recording ${audio.status}`);
```

Use the link exactly as you got it. Download the file and keep your own copy if you need it for longer:
after 7 days the link gives `410 LINK_EXPIRED`.

::: danger Treat the link like a password
Anyone who has it can listen to the call. Don't put it in a public place or a shared chat.
:::

For the recordings of a date range, use [Recording Export](/api/recordings).

## Response

Return `200 OK`. The body is ignored. `400`, `500`, and `503` are retried, with the count
and delay taken from the settings stored for your company. See [Webhooks](/webhooks/).
