# Customer Calls

Find every call with one customer, in and out, and download the recordings. Use it to show a
customer's call history in your CRM.

Both endpoints on this page need an [API key](/guide/authentication#getting-a-key) with the
`calls:read` scope.

## Find calls

<div class="endpoint"><span class="method get">GET</span><span class="path">/customer-calls</span></div>

### Parameters

| Parameter | In | Required | Type | Description |
| --- | --- | --- | --- | --- |
| `customerNumber` | Query | Yes | String | The customer's number, 9 to 15 digits. `0771234567` and `771234567` find the same calls. |
| `from`, `to` | Query | Yes | String | Calls that began from `from` up to, but not including, `to`. ISO 8601 with the offset, at most 366 days apart. |
| `direction` | Query | No | String | `INBOUND`, `OUTBOUND` or `ALL`. Default `ALL`. |
| `status` | Query | No | String | `ANSWERED`, `NOT_ANSWERED` or `ALL`. Default `ALL`. |
| `limit` | Query | No | Integer | Calls per page. Default `25`, maximum `100`. |
| `cursor` | Query | No | String | The `nextCursor` of the last page. Keep the other filters the same. |

::: warning Encode the plus sign
In a URL a plain `+` means a space. Write the offset as `%2B05:30`, or let `URLSearchParams` do it
for you.
:::

### Request

::: code-group

```bash [cURL]
curl 'https://pabx.dwesk.cloud/gateway/v1/customer-calls?customerNumber=0771234567&from=2026-12-01T00:00:00%2B05:30&to=2027-01-01T00:00:00%2B05:30' \
  -H 'X-API-Key: <YOUR_API_KEY>' \
  -H 'X-Transaction-Id: 3f2b8c1e-6d4a-4f9b-9a7e-2c5d8e1f0a64'
```

```ts [TypeScript]
import { randomUUID } from "node:crypto";

async function customerCalls(
  customerNumber: string,
  from: string,
  to: string,
  cursor?: string,
): Promise<CustomerCallPage> {
  const url = new URL(`${process.env.DWESK_API_BASE}/customer-calls`);
  url.searchParams.set("customerNumber", customerNumber);
  url.searchParams.set("from", from);
  url.searchParams.set("to", to);
  if (cursor) url.searchParams.set("cursor", cursor);

  const res = await fetch(url, {
    headers: {
      "X-API-Key": process.env.DWESK_API_KEY!,
      "X-Transaction-Id": randomUUID(),
    },
  });
  if (!res.ok) throw new Error(`customer-calls ${res.status}: ${await res.text()}`);

  return (await res.json()) as CustomerCallPage;
}
```

:::

`CustomerCallPage` is in [Types](/reference/types#customer-calls).

### Success response

`200 OK`, newest call first.

```json
{
  "items": [
    {
      "callId": 912044,
      "direction": "INBOUND",
      "customerNumber": "771234567",
      "flowId": 667,
      "status": "ANSWERED",
      "endReason": null,
      "startTime": "2026-12-20T09:00:59+05:30",
      "answerTime": "2026-12-20T09:01:21+05:30",
      "endTime": "2026-12-20T09:04:13+05:30",
      "recording": "READY",
      "legs": [
        { "liveCallId": 912044, "agentId": 311, "agentNumber": "761234567", "status": "MISSED" },
        { "liveCallId": 912047, "agentId": 318, "agentNumber": "762000001", "status": "ANSWERED" }
      ]
    }
  ],
  "nextCursor": null,
  "hasMore": false
}
```

| Field | Type | Description |
| --- | --- | --- |
| `callId` | Number | The call's ID on this page. Use it to download the recording. |
| `direction` | String | `INBOUND` when the customer called you, `OUTBOUND` when an agent called them. |
| `customerNumber` | String | The customer's number as it was saved, with or without the leading `0`. |
| `flowId` | Number \| null | The call flow the call went through. |
| `status` | String | `IN_PROGRESS`, `ANSWERED` or `NOT_ANSWERED`. |
| `endReason` | String \| null | Why nobody talked. Only for `NOT_ANSWERED`. See [below](#end-reasons). |
| `startTime` | String \| null | When the call began. |
| `answerTime` | String \| null | When an agent answered. |
| `endTime` | String \| null | When the call ended. |
| `recording` | String | `READY`: you can download it. `PENDING`: the call is running or has just ended, try again later. `NONE`: there isn't one. |
| `legs` | Array | One entry for each time an agent was rung, in order, up to 50. |

| `legs` field | Type | Description |
| --- | --- | --- |
| `liveCallId` | Number | Dwesk's ID for this attempt. |
| `agentId` | Number \| null | The agent's ID. |
| `agentNumber` | String \| null | The agent's phone number. |
| `status` | String \| null | How this attempt ended, such as `ANSWERED` or `MISSED`. |

::: warning This callId is only for this endpoint
It isn't the `id` in [Call Records](/api/call-records) or the `callId` in a webhook.
:::

::: tip A running call can appear under NOT_ANSWERED
The `status=NOT_ANSWERED` filter also returns calls that nobody has answered *yet*. They have
`"status": "IN_PROGRESS"`, so skip those if you only want finished calls.
:::

### End reasons

| Value | Meaning |
| --- | --- |
| `CUSTOMER_HUNG_UP` | The customer hung up before anyone answered. |
| `MISSED` | The phone rang and nobody picked up. |
| `BUSY` | The line was busy. |
| `REJECTED` | The call was rejected. |
| `CANCELLED` | The call was cancelled. |
| `UNREACHABLE` | The phone couldn't be reached. |
| `NO_ANSWER` | Any other reason. |

### Error responses

| Status | `code` | Why |
| --- | --- | --- |
| `400` | `VALIDATION_FAILED` | One or more parameters are missing or wrong. `fields` names each one. |
| `400` | `INVALID_CURSOR` | The cursor was changed, or belongs to other filters. Start again without it. |
| `403` | `INSUFFICIENT_SCOPE` | The key doesn't have `calls:read`. |

[Error Codes](/reference/errors) has the errors every endpoint can return.

## Download a recording

<div class="endpoint"><span class="method get">GET</span><span class="path">/customer-calls/{callId}/recording</span></div>

| Parameter | In | Required | Type | Description |
| --- | --- | --- | --- | --- |
| `callId` | Path | Yes | Number | The `callId` of a call whose `recording` is `READY`. |

::: code-group

```bash [cURL]
curl -o call-912044.wav 'https://pabx.dwesk.cloud/gateway/v1/customer-calls/912044/recording' \
  -H 'X-API-Key: <YOUR_API_KEY>' \
  -H 'X-Transaction-Id: 8a1d2f60-3f1c-4a52-b7de-5a0c6e9b7711'
```

```ts [TypeScript]
import { randomUUID } from "node:crypto";
import { writeFile } from "node:fs/promises";

const res = await fetch(`${process.env.DWESK_API_BASE}/customer-calls/912044/recording`, {
  headers: {
    "X-API-Key": process.env.DWESK_API_KEY!,
    "X-Transaction-Id": randomUUID(),
  },
});
if (!res.ok) throw new Error(`recording ${res.status}`);
await writeFile("call-912044.wav", Buffer.from(await res.arrayBuffer()));
```

:::

You get `200 OK` with the audio as the body. `Content-Type` is usually `audio/wav`, and can be
`audio/mpeg` or `audio/x-gsm` for older recordings. `Content-Disposition` has the file name.

The address works only with your API key, so you can't put it straight into a browser or an audio
player. Download the file on your server and serve it from there.

| Status | `code` | Why |
| --- | --- | --- |
| `400` | `INVALID_PARAMETER` | `callId` isn't a number. |
| `403` | `INSUFFICIENT_SCOPE` | The key doesn't have `calls:read`. |
| `404` | `RECORDING_NOT_FOUND` | Your company has no call with this ID, the call is still running, or it has no recording. |

To download the recordings of many calls at once, use [Recording Export](/api/recordings).
