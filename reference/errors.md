# Error Codes

Every endpoint uses normal HTTP status codes and the same error body. Endpoints that return audio, CSV
or a ZIP also send their errors as JSON.

```json
{
  "code": "VALIDATION_FAILED",
  "message": "Some fields are not valid",
  "transactionId": "3f2b8c1e-6d4a-4f9b-9a7e-2c5d8e1f0a64",
  "fields": {
    "toNumber": "must be 9 digits, or 10 with a leading 0",
    "startTime": "must not be in the past"
  }
}
```

| Field | Description |
| --- | --- |
| `code` | What went wrong. Use this in your code. It means the same thing on every endpoint. |
| `message` | The same in words, for your logs. The wording can change. |
| `transactionId` | The `X-Transaction-Id` you sent, or `null` if you didn't send a valid one. |
| `fields` | Only with `VALIDATION_FAILED`: each wrong field with its problem. |

## Every endpoint

| Status | `code` | Why |
| --- | --- | --- |
| `400` | `MISSING_TRANSACTION_ID` | The `X-Transaction-Id` header is missing or empty. |
| `400` | `INVALID_TRANSACTION_ID` | The transaction ID is longer than 64 characters or has characters that aren't allowed. |
| `401` | `UNAUTHORIZED` | The `X-API-Key` header is missing, or the key is wrong or cancelled. |
| `403` | `INSUFFICIENT_SCOPE` | The key doesn't have the [scope](/guide/authentication#getting-a-key) this endpoint needs. `message` names it. |
| `404` | `NOT_FOUND` | There is no endpoint at this address. |
| `405` | `METHOD_NOT_ALLOWED` | The endpoint exists, but not for this method. |
| `429` | `RATE_LIMITED` | More than 60 requests in a minute with one key. |
| `500`, `503` | `SERVER_ERROR` | Something failed on our side. Try again later. |

## Wrong input

| Status | `code` | Where | Why |
| --- | --- | --- | --- |
| `400` | `VALIDATION_FAILED` | Outbound calls, queue uploads, contents, direct mappings, recording exports, customer calls | One or more fields are missing or wrong. See `fields`. |
| `400` | `INVALID_PARAMETER` | All | A parameter is missing or wrong, or the body has the wrong format. `message` says which. |
| `400` | `INVALID_CURSOR` | Lists with a `cursor` | The cursor was changed or cut off, or belongs to another company or other filters. |
| `400` | `INVALID_LIMIT` | Call records | `limit` is less than 1 or more than 1000. |
| `400` | `INVALID_RANGE` | Call record counts, IVR call summary, IVR reports | `from` or `to` is wrong, or they are more than 31 days apart. |
| `413` | `FILE_TOO_LARGE` | Queue uploads, contents | The file is over 5 MB. |

## Things that don't exist or aren't allowed

| Status | `code` | Where | Why |
| --- | --- | --- | --- |
| `403` | `FEATURE_NOT_ENABLED` | IVR endpoints | The summary type, report, filter or recordings aren't turned on for your company. |
| `403` | `CONTENT_NOT_APPROVED` | Outbound calls | Content authorization is mandatory for your company, and a prompt isn't approved yet. |
| `403` | `INVALID_LINK` | Download links | The link was changed or cut off. |
| `404` | `NOT_FOUND` | Direct mappings | Your company has no mapping with this ID. |
| `404` | `FLOW_NOT_FOUND` | IVR endpoints | Your company has no flow with this `flowId`. |
| `404` | `AGENT_NOT_FOUND` | IVR reports, phone login | Your company has no agent with this `agentCli` or `agentId`. |
| `404` | `RECORDING_NOT_FOUND` | Recordings | Your company has no call with this ID, or it has no recording. |
| `409` | `CONFLICT` | Outbound calls, queue uploads | This `X-Transaction-Id` was already used, so the first request went through. |
| `409` | `CONFLICT` | Direct mappings | The customer already has a mapping in that time. |
| `409` | `PHONE_NOT_AVAILABLE` | Phone login | **Calls ring in the client's app** is off for this agent. |
| `410` | `LINK_EXPIRED` | Download links | The link is too old. Ask for a new one. |
| `429` | `TOO_EARLY` | Call records | You already have everything and called before `nextPollAfter`. |

## Trying again

| You got | What to do |
| --- | --- |
| `429` | Wait the number of seconds in the `Retry-After` header, then send it again. |
| `500` or `503` | Wait a little, then send it again. Wait longer after each failure. |
| No answer at all | Send it again. For outbound calls and queue uploads, use the **same** transaction ID, so nothing happens twice. |
| Any other `4xx` | Don't repeat it. Fix the request first. |

## Reporting a problem

Send us the transaction ID, the time and the endpoint. With those we can find your exact request. See
[Transaction IDs](/guide/authentication#transaction-ids).

## Webhooks

When Dwesk calls your server, it is your server that returns the status. See
[Responding](/webhooks/#responding) for what Dwesk does with it.
