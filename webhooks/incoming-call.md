# Incoming Call Webhook

Sent when a caller reaches the step of your call flow that connects them to an agent, just
before the agents' phones start ringing. Use it to look the caller up in your CRM or pop a
screen for the agent. It is sent once per call. A caller who hangs up earlier in the menus
doesn't produce one.

| | |
| --- | --- |
| Direction | Dwesk → your system |
| Method | `POST` |
| Content-Type | `application/json` |
| Target | The webhook URL stored for your company |

## Payload

| Field | Type | Description |
| --- | --- | --- |
| `customerCli` | String | The caller's phone number. Empty when the number is withheld. |
| `dateTime` | String (ISO-8601) | When the caller reached the agent step, with the timezone offset. |
| `callId` | String | Dwesk's ID for this call, a number sent as text. Can be empty. |
| `companyId` | String | Your company identifier. |
| `callFlowId` | String | The call flow used for routing. Can be empty. |

```json
{
  "customerCli": "94771234567",
  "dateTime": "2026-09-17T16:45:12+05:30",
  "callId": "421582",
  "companyId": "175363",
  "callFlowId": "635770"
}
```

::: tip dateTime is ISO-8601 here
This event uses full ISO-8601 with a timezone offset. The call-end events use
`yyyy-MM-dd HH:mm:ss` with no offset, in server local time. The two need different
parsing.
:::

## Handling

```ts
import express from "express";

interface IncomingCallWebhook {
  customerCli: string;
  dateTime: string;
  callId: string;
  companyId: string;
  callFlowId: string;
}

const app = express();
app.use(express.json());

app.post("/webhooks/dwesk/incoming", (req, res) => {
  const event = req.body as IncomingCallWebhook;

  res.sendStatus(200);

  void screenPop({
    callId: event.callId,
    number: event.customerCli,
    receivedAt: new Date(event.dateTime),
  });
});
```

## Response

Return `2xx` to acknowledge. Dwesk treats any other status as failed delivery, and retries
`400`, `500`, and `503` using the retry settings stored for your company.

::: warning callId is not transactionId
`callId` is a number Dwesk gives each inbound call. It has nothing to do with the
`transactionId` you supply when scheduling outbound calls, and the two are not
interchangeable as correlation keys.
:::
