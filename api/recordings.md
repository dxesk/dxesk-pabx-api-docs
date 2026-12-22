# Recording Export

Get the call recordings of a date range as one ZIP file. You ask for the export and get a download
link that works for 24 hours.

<div class="endpoint"><span class="method">POST</span><span class="path">/recording-exports</span></div>

| | |
| --- | --- |
| Scope | [`calls:read`](/guide/authentication#getting-a-key) |
| Content-Type | `application/json` |

::: tip Only need one recording?
Use [Customer Calls](/api/customer-calls#download-a-recording), the
[IVR Call Summary](/api/ivr-call-summary), or the `recordingUrl` in the
[Connect Agent Call End webhook](/webhooks/connect-agent-call-end).
:::

## Body

| Field | Required | Type | Description |
| --- | --- | --- | --- |
| `type` | Yes | String | Which recordings to export. See below. |
| `flowId` | Yes | Number | The call flow to export from. For `QUEUE_VOICEMAIL`, the queue ID. |
| `from` | Yes | String | First day, `yyyy-MM-dd`. |
| `to` | Yes | String | Last day, `yyyy-MM-dd`, included. At most 31 days in all. |

| `type` | What's in it |
| --- | --- |
| `CONNECT_AGENT` | Calls connected to an agent. |
| `OUT_DIAL` | Calls your agents made. |
| `IVR_VOICEMAIL` | Voicemails left in the menu. |
| `QUEUE_VOICEMAIL` | Voicemails left while waiting in a queue. |

Days are Sri Lanka time.

## Request

::: code-group

```bash [cURL]
curl -X POST 'https://pabx.dwesk.cloud/gateway/v1/recording-exports' \
  -H 'X-API-Key: <YOUR_API_KEY>' \
  -H 'X-Transaction-Id: 3f2b8c1e-6d4a-4f9b-9a7e-2c5d8e1f0a64' \
  -H 'Content-Type: application/json' \
  -d '{ "type": "CONNECT_AGENT", "flowId": 667, "from": "2026-12-01", "to": "2026-12-07" }'
```

```ts [TypeScript]
import { randomUUID } from "node:crypto";
import { createWriteStream } from "node:fs";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";

const res = await fetch(`${process.env.DWESK_API_BASE}/recording-exports`, {
  method: "POST",
  headers: {
    "X-API-Key": process.env.DWESK_API_KEY!,
    "X-Transaction-Id": randomUUID(),
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    type: "CONNECT_AGENT",
    flowId: 667,
    from: "2026-12-01",
    to: "2026-12-07",
  }),
});
if (!res.ok) throw new Error(`recording-exports ${res.status}: ${await res.text()}`);
const { url } = (await res.json()) as { url: string };

const zip = await fetch(url);
if (!zip.ok) throw new Error(`download ${zip.status}`);
await pipeline(Readable.fromWeb(zip.body as any), createWriteStream("recordings.zip"));
```

:::

## Success response

`201 Created`

```json
{
  "url": "https://pabx.dwesk.cloud/gateway/links/recording-exports?company=1005&type=CONNECT_AGENT&flowId=667&from=2026-12-01&to=2026-12-07&expires=1798014600&signature=...",
  "expiresAt": "2026-12-23T14:00:00+05:30",
  "calls": 214,
  "recordings": 198
}
```

| Field | Type | Description |
| --- | --- | --- |
| `url` | String | Where to download the ZIP. Use it exactly as it is. |
| `expiresAt` | String | When the link stops working. |
| `calls` | Number | Calls in the range. |
| `recordings` | Number | How many of them have a recording. |

## Downloading

The link is ready at once. It needs no API key and no transaction ID, so a browser can open it, and
you can use it more than once until it expires.

::: danger Treat the link like a password
Anyone who has it can download the recordings. Don't put it in a public place or a shared chat.
:::

The ZIP is built while it downloads, so a big one takes time and has no known size at the start.
Save it straight to disk, as in the example, rather than holding it in memory.

### What's in the ZIP

First `calls.csv`, with a row for every call, then the audio files.

| Column | Description |
| --- | --- |
| `id` | Dwesk's ID for the call. |
| `from`, `to` | The two numbers. In `CONNECT_AGENT` and `OUT_DIAL`, `from` is the agent. In the voicemail types it is the caller. |
| `startTime`, `endTime` | ISO 8601 with the offset. |
| `file` | The name of the audio file in the ZIP. Empty when the call has no recording. |

Calls are newest first. If there were no calls, the ZIP holds only the CSV with its header.

## Error responses

When you ask for the export:

| Status | `code` | Why |
| --- | --- | --- |
| `400` | `VALIDATION_FAILED` | One or more fields are wrong. `fields` names each one. |
| `400` | `INVALID_PARAMETER` | The body isn't JSON. |
| `403` | `INSUFFICIENT_SCOPE` | The key doesn't have `calls:read`. |

An export can hold up to 20,000 calls. Above that, `fields.to` is
`too many calls, choose fewer days`.

When you download:

| Status | `code` | Why |
| --- | --- | --- |
| `403` | `INVALID_LINK` | The link was changed or cut off. |
| `410` | `LINK_EXPIRED` | The link is older than 24 hours. Ask for a new export. |
| `429` | `RATE_LIMITED` | Too many exports are downloading at the moment. Wait `Retry-After` seconds. |

[Error Codes](/reference/errors) has the errors every endpoint can return.
