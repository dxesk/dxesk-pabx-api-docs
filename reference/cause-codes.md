# Cause Codes

The `cause` field on the [Queue Call End webhook](/webhooks/queue-call-end) explains how
a call ended. It is only meaningful alongside `status`.

| Status | Cause | Meaning |
| --- | --- | --- |
| `SUCCESS` | `001` | Hangup by agent. The agent ended the call. |
| `SUCCESS` | `002` | Hangup by customer. The customer ended the call. |
| `FAILED` | `001` | The agent ended the call before the customer answered. |
| `FAILED` | `003` | The customer didn't answer. |
| `FAILED` | `004` | The customer rejected the call, or answered and hung up while waiting for an agent. |
| `FAILED` | `005` | The customer's line was busy. |

A failed call with no known reason arrives without a `cause`.

## Interpreting

With `status: "SUCCESS"`, `001` and `002` both mean the conversation happened. They differ only in who hung up
first, so for reporting both count as connected calls.

Every `FAILED` call has `totalTime: 0` and `agentCli: null`, because the customer was never
connected to an agent.

```ts
type Cause = "001" | "002" | "003" | "004" | "005";

function outcome(status: string, cause?: Cause) {
  if (status === "SUCCESS") {
    return cause === "001" ? "ended-by-agent" : "ended-by-customer";
  }
  switch (cause) {
    case "003":
      return "no-answer";
    case "004":
      return "rejected-or-abandoned";
    case "005":
      return "busy";
    default:
      return "failed";
  }
}
```

::: tip A rising 004 rate is worth a look
`004` includes customers who answered and hung up before an agent joined. Long waiting
prompts, or too few agents in the queue, make that more likely.
:::

## Call status values

The platform uses different status vocabularies depending on the event. They are not
interchangeable.

| Event | Field | Values |
| --- | --- | --- |
| [Pre-Connect](/webhooks/pre-connect) | `status` | `ANSWERED` |
| [Queue Call End](/webhooks/queue-call-end) | `status` | `SUCCESS`, `FAILED` |
| [Outbound Call End](/webhooks/outbound-call-end) | `callStatus` | `SUCCESS`, `FAILED` |
| [Connect Agent Call End](/webhooks/connect-agent-call-end) | `status` | `ANSWERED`, `FAILED` |

::: warning ANSWERED means two different things
On the pre-connect event it means the customer picked up and the call is still running. On
the connect-agent call-end event it means the call completed successfully. Tell them apart
by which endpoint received the webhook, not by the value alone.
:::
