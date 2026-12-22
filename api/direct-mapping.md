# Direct Agent Mapping

Connect a customer to one agent. While the mapping is active, that customer's calls to your hotline
ring the agent directly, without the menu or the queue.

If your agents are X, Y and Z, and customer A should always reach X, map A to X.

A mapping has a start and an end, and you can cancel it early. Both endpoints on this page need an
[API key](/guide/authentication#getting-a-key) with the `mappings:write` scope.

## Before you start

Direct mapping is off by default. Ask your Dwesk contact to turn it on, and tell them:

- which agents should take mapped calls
- how long each agent's permission should last. It has its own end date, and mapped calls stop
  reaching the agent after it

Until that is done you can create mappings, but calls keep going through the menu.

## Create a mapping

<div class="endpoint"><span class="method">POST</span><span class="path">/direct-mappings</span></div>

### Body

`Content-Type: application/json`

| Field | Required | Type | Description |
| --- | --- | --- | --- |
| `agentNumber` | Yes | String | The phone number of the agent to ring. Must be an agent of your company. |
| `customerNumber` | Yes | String | The customer's number, or `ANY` for every caller. |
| `hotlineNumber` | Yes | String | Your company's hotline. |
| `validFrom` | No | String | When the mapping starts, ISO 8601 with the offset. Default: now. |
| `validUntil` | No | String | When it ends. Default: 24 hours after `validFrom`. |

Numbers are 9 digits, or 10 starting with `0`. Both forms mean the same number.

### Request

::: code-group

```bash [cURL]
curl -X POST 'https://pabx.dwesk.cloud/gateway/v1/direct-mappings' \
  -H 'X-API-Key: <YOUR_API_KEY>' \
  -H 'X-Transaction-Id: 3f2b8c1e-6d4a-4f9b-9a7e-2c5d8e1f0a64' \
  -H 'Content-Type: application/json' \
  -d '{
    "agentNumber": "0761234567",
    "customerNumber": "0771234567",
    "hotlineNumber": "<YOUR_HOTLINE_NUMBER>",
    "validFrom": "2026-12-28T10:00:00+05:30",
    "validUntil": "2026-12-29T10:00:00+05:30"
  }'
```

```ts [TypeScript]
import { randomUUID } from "node:crypto";

async function createMapping(body: DirectMappingRequest): Promise<DirectMapping> {
  const res = await fetch(`${process.env.DWESK_API_BASE}/direct-mappings`, {
    method: "POST",
    headers: {
      "X-API-Key": process.env.DWESK_API_KEY!,
      "X-Transaction-Id": randomUUID(),
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`direct-mappings ${res.status}: ${await res.text()}`);

  return (await res.json()) as DirectMapping;
}
```

:::

`DirectMappingRequest` and `DirectMapping` are in [Types](/reference/types#direct-mappings).

### Success response

`201 Created`

```json
{
  "id": 5821,
  "agentNumber": "761234567",
  "customerNumber": "771234567",
  "hotlineNumber": "0112345678",
  "validFrom": "2026-12-28T10:00:00+05:30",
  "validUntil": "2026-12-29T10:00:00+05:30"
}
```

Agent and customer numbers come back without the leading `0`. Save the `id`: you need it to cancel
the mapping.

### Error responses

| Status | `code` | Why |
| --- | --- | --- |
| `400` | `VALIDATION_FAILED` | One or more fields are wrong. `fields` names each one. |
| `400` | `INVALID_PARAMETER` | The body isn't JSON. |
| `403` | `INSUFFICIENT_SCOPE` | The key doesn't have `mappings:write`. |
| `409` | `CONFLICT` | This customer already has a mapping on this hotline in that time. |

[Error Codes](/reference/errors) has the errors every endpoint can return.

```json
{
  "code": "VALIDATION_FAILED",
  "message": "Some fields are not valid",
  "transactionId": "3f2b8c1e-6d4a-4f9b-9a7e-2c5d8e1f0a64",
  "fields": { "agentNumber": "must belong to this company" }
}
```

### One mapping per customer at a time

A customer can have only one active mapping on a hotline at any moment, whichever agent it is for.
A second one for an overlapping time gets `409`. One that starts exactly when the other ends is fine.

::: warning ANY takes the whole hotline
`"customerNumber": "ANY"` sends every caller to one agent. It overlaps with every other mapping, so
you can't create it while a customer has one, and you can't map a customer while it is active.
:::

## Cancel a mapping

<div class="endpoint"><span class="method delete">DELETE</span><span class="path">/direct-mappings/{id}</span></div>

| Parameter | In | Required | Type | Description |
| --- | --- | --- | --- | --- |
| `id` | Path | Yes | Number | The `id` from the create response. |

::: code-group

```bash [cURL]
curl -X DELETE 'https://pabx.dwesk.cloud/gateway/v1/direct-mappings/5821' \
  -H 'X-API-Key: <YOUR_API_KEY>' \
  -H 'X-Transaction-Id: 8a1d2f60-3f1c-4a52-b7de-5a0c6e9b7711'
```

```ts [TypeScript]
import { randomUUID } from "node:crypto";

async function cancelMapping(id: number): Promise<void> {
  const res = await fetch(`${process.env.DWESK_API_BASE}/direct-mappings/${id}`, {
    method: "DELETE",
    headers: {
      "X-API-Key": process.env.DWESK_API_KEY!,
      "X-Transaction-Id": randomUUID(),
    },
  });
  if (!res.ok) throw new Error(`direct-mappings ${res.status}: ${await res.text()}`);
}
```

:::

You get `204 No Content` with an empty body. Cancelling a mapping that is already cancelled or over
also gives `204`, so it is safe to repeat.

| Status | `code` | Why |
| --- | --- | --- |
| `400` | `INVALID_PARAMETER` | `id` isn't a number. |
| `403` | `INSUFFICIENT_SCOPE` | The key doesn't have `mappings:write`. |
| `404` | `NOT_FOUND` | Your company has no mapping with this `id`. |

## Moving a customer to another agent

Cancel the old mapping first, then create the new one. The other way round gets `409`.

```ts
await cancelMapping(oldMappingId);

const mapping = await createMapping({
  agentNumber: "0762000001",
  customerNumber: "0771234567",
  hotlineNumber: process.env.DWESK_HOTLINE!,
});
```
