# Outbound Calls

Schedule a call to one customer number, playing audio you have already
[uploaded](/api/content-upload), and read the result afterwards.

| Type | What the customer hears |
| --- | --- |
| `CAMPAIGN` | One prompt plays, then the call ends. |
| `SURVEY` | An opening prompt plays, the customer presses a key, and the prompt for that key plays. |

Both endpoints on this page need an [API key](/guide/authentication#getting-a-key) with the
`calls:send` scope.

## Schedule a call

<div class="endpoint"><span class="method">POST</span><span class="path">/outbound-calls</span></div>

### Body

`Content-Type: application/json`

| Field | Required | Type | Description |
| --- | --- | --- | --- |
| `type` | Yes | String | `CAMPAIGN` or `SURVEY`. |
| `toNumber` | Yes | String | The customer's number: 10 digits with the leading `0`, or 9 without it. |
| `startTime` | Yes | String | When to place the call, ISO 8601 with the offset. Must not be in the past. |
| `serviceId` | Yes | String | The service of one of your call flows, such as `10042.1.1999.2000`. |
| `contentId` | `CAMPAIGN` only | Number | The prompt to play. |
| `contents` | `SURVEY` only | Object | The prompts of the survey. See [below](#survey). |

Every prompt must have been uploaded under the same `serviceId`. Sending `contents` with a
`CAMPAIGN`, or `contentId` with a `SURVEY`, is an error.

The call has no ID of its own in the body. The `X-Transaction-Id` header is your reference: it comes
back in the [results](#results) and in the
[Outbound Call End webhook](/webhooks/outbound-call-end).

### Campaign

::: code-group

```bash [cURL]
curl -X POST 'https://pabx.dwesk.cloud/gateway/v1/outbound-calls' \
  -H 'X-API-Key: <YOUR_API_KEY>' \
  -H 'X-Transaction-Id: 3f2b8c1e-6d4a-4f9b-9a7e-2c5d8e1f0a64' \
  -H 'Content-Type: application/json' \
  -d '{
    "type": "CAMPAIGN",
    "toNumber": "0771234567",
    "startTime": "2026-12-28T11:00:00+05:30",
    "serviceId": "<YOUR_SERVICE_ID>",
    "contentId": 40010
  }'
```

```ts [TypeScript]
import { randomUUID } from "node:crypto";

const transactionId = randomUUID();

const res = await fetch(`${process.env.DWESK_API_BASE}/outbound-calls`, {
  method: "POST",
  headers: {
    "X-API-Key": process.env.DWESK_API_KEY!,
    "X-Transaction-Id": transactionId,
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    type: "CAMPAIGN",
    toNumber: "0771234567",
    startTime: "2026-12-28T11:00:00+05:30",
    serviceId: process.env.DWESK_SERVICE_ID,
    contentId: 40010,
  }),
});

if (!res.ok) throw new Error(`outbound-calls ${res.status}: ${await res.text()}`);
const call = await res.json();
```

:::

### Survey

`contents` holds one content ID for each prompt. All of these are required:

| Field | Plays when |
| --- | --- |
| `contents.initial` | The customer answers. |
| `contents.keys` | The customer presses one of these keys. An object with at least one key from `1` to `9`. |
| `contents.invalid` | The customer presses a key that isn't in `contents.keys`. |
| `contents.noInput` | The customer presses nothing for 5 seconds. The survey then asks again. |

::: code-group

```bash [cURL]
curl -X POST 'https://pabx.dwesk.cloud/gateway/v1/outbound-calls' \
  -H 'X-API-Key: <YOUR_API_KEY>' \
  -H 'X-Transaction-Id: 8a1d2f60-3f1c-4a52-b7de-5a0c6e9b7711' \
  -H 'Content-Type: application/json' \
  -d '{
    "type": "SURVEY",
    "toNumber": "0771234567",
    "startTime": "2026-12-28T11:00:00+05:30",
    "serviceId": "<YOUR_SERVICE_ID>",
    "contents": {
      "initial": 40013,
      "keys": { "1": 40010, "2": 40015 },
      "invalid": 40012,
      "noInput": 40011
    }
  }'
```

```ts [TypeScript]
import { randomUUID } from "node:crypto";

const res = await fetch(`${process.env.DWESK_API_BASE}/outbound-calls`, {
  method: "POST",
  headers: {
    "X-API-Key": process.env.DWESK_API_KEY!,
    "X-Transaction-Id": randomUUID(),
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    type: "SURVEY",
    toNumber: "0771234567",
    startTime: "2026-12-28T11:00:00+05:30",
    serviceId: process.env.DWESK_SERVICE_ID,
    contents: {
      initial: 40013,
      keys: { "1": 40010, "2": 40015 },
      invalid: 40012,
      noInput: 40011,
    },
  }),
});
```

:::

### Success response

`202 Accepted`

```json
{
  "callId": 48213,
  "campaignId": 57120,
  "type": "CAMPAIGN",
  "toNumber": "0771234567",
  "startTime": "2026-12-28T11:00:00+05:30"
}
```

| Field | Type | Description |
| --- | --- | --- |
| `callId` | Number | Dwesk's ID for this call, the same one the results use. |
| `campaignId` | Number | A number Dwesk gives the call. You can look the call up by it. |
| `type`, `toNumber`, `startTime` | | What was scheduled. `toNumber` always has the leading `0`. |

`202` means the call is scheduled, not that it has happened. To find out how it went, read the
[results](#results) or receive the [Outbound Call End webhook](/webhooks/outbound-call-end).

### If you get no answer

If the connection drops before you get a response, send the same request again with the **same**
`X-Transaction-Id`. If the first one had been accepted you get `409 CONFLICT`, and the
customer isn't called twice. If it hadn't, the call is scheduled now.

For a new call, always use a new transaction ID.

### Error responses

| Status | `code` | Why |
| --- | --- | --- |
| `400` | `VALIDATION_FAILED` | One or more fields are wrong. `fields` names each one. |
| `400` | `INVALID_PARAMETER` | The body isn't JSON. |
| `403` | `INSUFFICIENT_SCOPE` | The key doesn't have `calls:send`. |
| `403` | `CONTENT_NOT_APPROVED` | Content authorization is mandatory for your company, and a prompt isn't approved yet. |
| `409` | `CONFLICT` | This `X-Transaction-Id` was already used for an outbound call. |

[Error Codes](/reference/errors) has the errors every endpoint can return. All wrong fields come
back together, so you can fix them in one go:

```json
{
  "code": "VALIDATION_FAILED",
  "message": "Some fields are not valid",
  "transactionId": "8a1d2f60-3f1c-4a52-b7de-5a0c6e9b7711",
  "fields": {
    "startTime": "must not be in the past",
    "contents.keys.2": "is not a content of this service"
  }
}
```

| Field message | What to do |
| --- | --- |
| `is not a call flow of this company` | Check `serviceId`. It must belong to a call flow of your company. |
| `is not a content of this service` | The content ID doesn't exist, or was uploaded under another `serviceId`. |
| `is not on the phone system yet, try again in a minute` | You uploaded the prompt moments ago. Wait a minute and send the request again. |
| `the company has no hotline number` | Contact us. Calls go out from your hotline number. |

## Results

<div class="endpoint"><span class="method get">GET</span><span class="path">/outbound-calls</span></div>

Lists your campaign and survey calls with their outcome, newest first.

### Parameters

Send `transactionId`, `campaignId`, or `from` and `to` together. You can combine them.

| Parameter | In | Required | Type | Description |
| --- | --- | --- | --- | --- |
| `transactionId` | Query | One of these | String | The `X-Transaction-Id` you scheduled the call with. |
| `campaignId` | Query | One of these | Number | The `campaignId` from the response. |
| `from`, `to` | Query | One of these | String | Calls scheduled from `from` up to, but not including, `to`. ISO 8601 with the offset, at most 31 days apart. |
| `limit` | Query | No | Integer | Calls per page. Default `50`, maximum `200`. |
| `cursor` | Query | No | String | The `nextCursor` of the last page. Keep the other filters the same. |

::: warning Encode the plus sign
In a URL a plain `+` means a space. Write the offset as `%2B05:30`, or let `URLSearchParams` do it
for you.
:::

### Request

::: code-group

```bash [cURL]
curl 'https://pabx.dwesk.cloud/gateway/v1/outbound-calls?from=2026-12-28T00:00:00%2B05:30&to=2026-12-29T00:00:00%2B05:30' \
  -H 'X-API-Key: <YOUR_API_KEY>' \
  -H 'X-Transaction-Id: 5c0f7d3a-91b2-4e0d-8a4f-1f6f0c2b9e10'
```

```ts [TypeScript]
import { randomUUID } from "node:crypto";

async function outboundCalls(from: string, to: string): Promise<OutboundCall[]> {
  const calls: OutboundCall[] = [];
  let cursor: string | null = null;

  do {
    const url = new URL(`${process.env.DWESK_API_BASE}/outbound-calls`);
    url.searchParams.set("from", from);
    url.searchParams.set("to", to);
    url.searchParams.set("limit", "200");
    if (cursor) url.searchParams.set("cursor", cursor);

    const res = await fetch(url, {
      headers: {
        "X-API-Key": process.env.DWESK_API_KEY!,
        "X-Transaction-Id": randomUUID(),
      },
    });
    if (!res.ok) throw new Error(`outbound-calls ${res.status}`);

    const page = (await res.json()) as OutboundCallPage;
    calls.push(...page.items);
    cursor = page.nextCursor;
  } while (cursor);

  return calls;
}
```

:::

`OutboundCall` and `OutboundCallPage` are in [Types](/reference/types#outbound-calls).

### Success response

`200 OK`

```json
{
  "items": [
    {
      "callId": 48214,
      "transactionId": "8a1d2f60-3f1c-4a52-b7de-5a0c6e9b7711",
      "campaignId": 57121,
      "type": "SURVEY",
      "toNumber": "0771234567",
      "status": "ANSWERED",
      "reason": "SUCCESS",
      "pressedKeys": ["2"],
      "scheduledTime": "2026-12-28T11:00:00+05:30",
      "answeredTime": "2026-12-28T11:00:14+05:30",
      "endTime": "2026-12-28T11:00:52+05:30"
    }
  ],
  "nextCursor": null,
  "hasMore": false
}
```

| Field | Type | Description |
| --- | --- | --- |
| `callId` | Number | Dwesk's ID for the call. |
| `transactionId` | String | The `X-Transaction-Id` you scheduled it with. |
| `campaignId` | Number \| null | The number Dwesk gave the call. |
| `type` | String | `CAMPAIGN` or `SURVEY`. |
| `toNumber` | String | The number called. |
| `status` | String | See [below](#call-status). |
| `reason` | String \| null | The phone system's own word for the outcome, such as `USER_BUSY`. Good for logs, but use `status` in your code. |
| `pressedKeys` | Array | Survey only: the keys the customer pressed, in order, including keys that weren't an option. Empty when there are none. |
| `scheduledTime` | String | When the call was due. |
| `answeredTime` | String \| null | When the customer answered. |
| `endTime` | String \| null | When the call ended. |

`nextCursor` is `null` on the last page.

### Call status

| Value | Meaning |
| --- | --- |
| `QUEUED` | Waiting for its start time, or for a free line. |
| `IN_PROGRESS` | Being dialled, or the customer is on the line. |
| `ANSWERED` | The customer answered and the call is over. |
| `NOT_ANSWERED` | The call is over and didn't succeed: no answer, busy or rejected. |
| `STOPPED` | Someone stopped it. |

### Error responses

| Status | `code` | Why |
| --- | --- | --- |
| `400` | `VALIDATION_FAILED` | No filter was sent, or one is wrong. `fields` says which. |
| `400` | `INVALID_CURSOR` | The cursor was changed, or belongs to other filters. Start again without it. |
| `403` | `INSUFFICIENT_SCOPE` | The key doesn't have `calls:send`. |
