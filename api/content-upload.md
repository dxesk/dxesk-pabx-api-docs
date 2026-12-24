# Content Upload

Upload an audio prompt and get back a `contentId`. Upload a prompt once and use its ID in as many
[outbound calls](/api/outbound-call) as you like.

<div class="endpoint"><span class="method">POST</span><span class="path">/contents</span></div>

| | |
| --- | --- |
| Scope | [`contents:write`](/guide/authentication#getting-a-key) |
| Content-Type | `multipart/form-data` |

## Parts

| Part | Required | Content | Description |
| --- | --- | --- | --- |
| `file` | Yes | WAV file, up to 5 MB | A-law or mu-law, 8-bit, 8 kHz, mono, with a name that ends in `.wav`. [Audio Requirements](/reference/audio) shows how to convert a file. |
| `meta` | Yes | JSON | The fields below, with the part's own `Content-Type: application/json`. |

| `meta` field | Required | Type | Description |
| --- | --- | --- | --- |
| `serviceId` | Yes | String | The service the prompt belongs to, such as `10042.1.1999.2000`. Use the same one when you schedule the call. |
| `agentId` | Yes | Number | The Dwesk ID of the agent the prompt is saved under. This is the agent's ID in Dwesk, not their extension or phone number. The agent needs permission to add content. |

## Request

::: code-group

```bash [cURL]
curl -X POST 'https://pabx.dwesk.cloud/gateway/v1/contents' \
  -H 'X-API-Key: <YOUR_API_KEY>' \
  -H 'X-Transaction-Id: 3f2b8c1e-6d4a-4f9b-9a7e-2c5d8e1f0a64' \
  -F 'file=@./welcome.wav;type=audio/wav' \
  -F 'meta={"serviceId": "<YOUR_SERVICE_ID>", "agentId": 1234};type=application/json'
```

```ts [TypeScript]
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { basename } from "node:path";

async function uploadContent(path: string): Promise<number> {
  const meta = {
    serviceId: process.env.DWESK_SERVICE_ID,
    agentId: Number(process.env.DWESK_AGENT_ID),
  };

  const form = new FormData();
  form.set("file", new Blob([await readFile(path)], { type: "audio/wav" }), basename(path));
  form.set("meta", new Blob([JSON.stringify(meta)], { type: "application/json" }));

  const res = await fetch(`${process.env.DWESK_API_BASE}/contents`, {
    method: "POST",
    headers: {
      "X-API-Key": process.env.DWESK_API_KEY!,
      "X-Transaction-Id": randomUUID(),
    },
    body: form,
  });
  if (!res.ok) throw new Error(`contents ${res.status}: ${await res.text()}`);

  const { contentId } = (await res.json()) as { contentId: number };
  return contentId;
}
```

:::

## Success response

`201 Created`

```json
{
  "contentId": 40010,
  "serviceId": "10042.1.1999.2000",
  "agentId": 1234
}
```

Save the `contentId`. A new prompt can take up to a minute to reach the phone system. If you schedule
a call with it before then, you get a field error asking you to try again in a minute.

::: warning Uploading twice makes two prompts
This endpoint doesn't check whether you've sent a file before. If you get no answer and send it
again, you may end up with two copies. That does no harm: use the ID you got back.
:::

## Error responses

| Status | `code` | Why |
| --- | --- | --- |
| `400` | `VALIDATION_FAILED` | A field, a part or the file is wrong. `fields` says which. |
| `400` | `INVALID_PARAMETER` | The body isn't `multipart/form-data`, or `meta` isn't JSON or has no `application/json` content type. |
| `403` | `INSUFFICIENT_SCOPE` | The key doesn't have `contents:write`. |
| `403` | `CONTENT_NOT_APPROVED` | Content authorization is mandatory for your company. You get this when you use the prompt in a call before it is approved. |
| `413` | `FILE_TOO_LARGE` | The file is over 5 MB. |
| `503` | `SERVER_ERROR` | Prompts can't be saved right now. Try again later. |

[Error Codes](/reference/errors) has the errors every endpoint can return.

```json
{
  "code": "VALIDATION_FAILED",
  "message": "Some fields are not valid",
  "transactionId": "3f2b8c1e-6d4a-4f9b-9a7e-2c5d8e1f0a64",
  "fields": { "file": "must be A-law or mu-law" }
}
```

| Field | Message | Why |
| --- | --- | --- |
| `file` | `name must end in .wav` | The file name has another ending. |
| `file` | `is not a WAV file` | The content isn't WAV, whatever the name says. |
| `file` | `must be A-law or mu-law`, `must be 8 bit`, `must be mono`, `must be 8 kHz` | [Convert](/reference/audio#converting) the file first. |
| `serviceId` | `is not a service of this company` | The service doesn't exist or isn't yours. |
| `agentId` | `is not an agent of this company` | No agent of your company has this ID. |
| `agentId` | `may not add content` | The agent doesn't have permission to add content. |
