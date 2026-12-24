# Authentication

Every endpoint uses the same authentication: an API key in the `X-API-Key` header and a
[transaction ID](#transaction-ids) in the `X-Transaction-Id` header. There are no passwords,
tokens to refresh or OAuth.

```bash
curl 'https://pabx.dwesk.cloud/gateway/v1/call-records' \
  -H 'X-API-Key: <YOUR_API_KEY>' \
  -H 'X-Transaction-Id: 3f2b8c1e-6d4a-4f9b-9a7e-2c5d8e1f0a64'
```

```ts
import { randomUUID } from "node:crypto";

const res = await fetch(`${process.env.DWESK_API_BASE}/call-records`, {
  headers: {
    "X-API-Key": process.env.DWESK_API_KEY!,
    "X-Transaction-Id": randomUUID(),
  },
});
```

::: danger Never call the API from a browser
Anyone who sees your key can use it. Call the API only from a server you control, and keep the
key in an environment variable or a secret manager, never in frontend code, a committed `.env`
or a shared Postman collection.
:::

## Getting a key

Your company admin creates keys in Dwesk Admin under **API keys**, or your Dwesk contact can
create one for you. Each key belongs to one company and only reaches that company's data, so
you never send a company ID: the key says which company you are.

A key also has **scopes**, which decide what it may do. Give each system only the scopes it needs.

| Scope | Allows |
| --- | --- |
| `calls:read` | Call records and counts, IVR summaries, reports and recordings, recording exports, customer call search |
| `calls:send` | Scheduling outbound calls and reading their results |
| `queues:write` | Uploading numbers into a dialler queue |
| `mappings:write` | Creating and cancelling direct agent mappings |
| `contents:write` | Uploading audio prompts |
| `phone:connect` | Getting an agent's phone login, to answer their calls in your own app |

A request outside the key's scopes gets `403`:

```json
{ "code": "INSUFFICIENT_SCOPE", "message": "This API key needs the calls:send scope", "transactionId": "3f2b8c1e-6d4a-4f9b-9a7e-2c5d8e1f0a64" }
```

### Looking after your key

API keys start with `dxk_`. We show you the key once, when we hand it over. We store only a
hash of it, so we can't send it again later. If you lose it, ask for a new one.

Keep the key safe, the same way as a password. Only use it from your own server, and keep it
in a secret manager or an environment variable. Send it in the `X-API-Key` header only. Never
put it in a URL, because URLs end up in logs and browser history.

Your company can have up to 10 keys at the same time. Use a separate key for each system that
calls the gateway, so you can cancel one without stopping the others.

### Changing a key

To replace a key without downtime:

1. Create a new key in Dwesk Admin, or ask your Dwesk contact for one.
2. Switch your systems to the new key.
3. Cancel the old one in Dwesk Admin, or ask us to.

Cancelling takes effect at once. From then on, requests with the old key get `401`. If a key
leaks, ask us to cancel it straight away and give you a new one.

### Limits

Each key can make 60 requests a minute. Above that you get `429 RATE_LIMITED`, with a
`Retry-After` header that says how many seconds to wait. Separate keys have separate limits.

### Wrong or missing key

If the key is missing, wrong or cancelled, you get HTTP `401`:

```json
{ "code": "UNAUTHORIZED", "message": "Missing or invalid API key", "transactionId": "3f2b8c1e-6d4a-4f9b-9a7e-2c5d8e1f0a64" }
```

## Webhooks

Webhooks go the other way: Dwesk calls your server. Your endpoint checks that a request
really came from Dwesk, either with an HMAC signature (recommended) or with a key you give
us. [Webhooks Overview](/webhooks/) explains both.

## Transaction IDs

Every request you send to the gateway must have a transaction ID in the `X-Transaction-Id`
header. It is your own reference for that request. If something goes wrong, give us the
transaction ID and we can find exactly that request in our logs.

| Rule | Detail |
| --- | --- |
| Format | Any text or number, up to 64 characters. Letters, digits, `-`, `_`, `.` and `:` only. |
| Recommended | A UUID, for example from `crypto.randomUUID()`. |
| Unique | Use a new one for every request. The one exception is [below](#sending-a-request-again). |
| Keep it | Log it on your side together with what you sent. |

We send the same value back in the `X-Transaction-Id` response header, and in the
`transactionId` field of every error body. Error responses also tell you when it is missing or
wrong:

| Status | `code` | Why |
| --- | --- | --- |
| `400` | `MISSING_TRANSACTION_ID` | There is no `X-Transaction-Id` header, or it is empty. |
| `400` | `INVALID_TRANSACTION_ID` | It is longer than 64 characters or has other characters. |

```ts
import { randomUUID } from "node:crypto";

const res = await fetch(url, {
  headers: {
    "X-API-Key": process.env.DWESK_API_KEY!,
    "X-Transaction-Id": randomUUID(),
  },
});
```

### Sending a request again

Two endpoints check that a transaction ID is used only once:
[`POST /outbound-calls`](/api/outbound-call) and [`POST /queue-uploads`](/api/queue-upload). If you send
one of these and get no answer, send it again with the **same** transaction ID. If the first request
had gone through you get `409 CONFLICT`, and nobody is called twice.

### Reporting a problem

When you contact us about a problem, send the transaction ID, the time of the request and the
endpoint you called.

