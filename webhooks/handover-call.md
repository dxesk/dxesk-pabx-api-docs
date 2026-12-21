# Handed-Over Call Webhook

Sent for every call to a [handed-over extension](/guide/call-handover): when it starts ringing,
when someone answers and when it ends. Use it to look the caller up in your CRM while the
call rings, and to keep a record of calls that nobody answered.

| | |
| --- | --- |
| Direction | Dwesk → your system |
| Method | `POST` |
| Content-Type | `application/json` |
| Target | The handover webhook URL stored for your company |
| Signed with | HMAC-SHA256, using a secret Dwesk gives you |

## Getting set up

Like the other [webhooks](/webhooks/), you can't set this up yourself. Send the Dwesk team the
HTTPS URL where you want these events. We save it for your company and send you a signing
secret for it.

## Events

| `event` | Sent when |
| --- | --- |
| `RINGING` | The call reaches the extension. If a device is signed in, it starts ringing at the same moment. |
| `ANSWERED` | Your app answers the call. |
| `ENDED` | The call ends, or leaves the extension without being answered. |

Every call gets a `RINGING` and an `ENDED`. It gets an `ANSWERED` only if your app answered.

## Payload

```json
{
  "event": "RINGING",
  "callId": "9f6d6a0e-7f2f-4ec7-9064-f4b8352e3a5a",
  "companyId": 1005,
  "extension": "2001",
  "sessionId": "ps_8fK2mQ7xLp4Vd9Rt",
  "customerCli": "0771234567",
  "callFlowId": 667,
  "dateTime": "2026-12-21T10:15:02+05:30"
}
```

```json
{
  "event": "ENDED",
  "callId": "9f6d6a0e-7f2f-4ec7-9064-f4b8352e3a5a",
  "companyId": 1005,
  "extension": "2001",
  "sessionId": "ps_8fK2mQ7xLp4Vd9Rt",
  "customerCli": "0771234567",
  "callFlowId": 667,
  "dateTime": "2026-12-21T10:18:47+05:30",
  "result": "ANSWERED",
  "ringSeconds": 6,
  "talkSeconds": 219,
  "endedBy": "CUSTOMER"
}
```

| Field | Type | Description |
| --- | --- | --- |
| `event` | String | `RINGING`, `ANSWERED` or `ENDED`. |
| `callId` | String | Unique for each call. The same value is in the `X-Dwesk-Call-Id` header of the call your app receives. |
| `companyId` | Long | Your company ID. |
| `extension` | String | The handed-over extension the call went to. |
| `sessionId` | String \| null | The session that had the extension when the call arrived. `null` if it had none. |
| `customerCli` | String | The caller's number. |
| `callFlowId` | Long \| null | The call flow that sent the call to the extension. |
| `dateTime` | String | When this event happened. Sri Lanka time, ISO 8601 with `+05:30`. |
| `result` | String | `ENDED` only. How the call ended. See [results](#results). |
| `ringSeconds` | Integer | `ENDED` only. How long it rang at the extension. |
| `talkSeconds` | Integer | `ENDED` only. Time from answer to hang-up. `0` if nobody answered. |
| `endedBy` | String \| null | `ENDED` only, when `result` is `ANSWERED`. `CUSTOMER` or `EXTENSION`, whoever hung up first. |

### Results

| `result` | Meaning |
| --- | --- |
| `ANSWERED` | Your app answered and the call has finished. |
| `NO_ANSWER` | It rang until the ring time ran out. The call went on to the next step of your call flow. |
| `REJECTED` | Your app rejected the call. The call went on to the next step of your call flow. |
| `NOT_SIGNED_IN` | No device was signed in to the extension, so it didn't ring. The call went on to the next step of your call flow. |
| `CUSTOMER_HUNG_UP` | The customer hung up while it was ringing. |

The call still shows up in your [call records](/api/call-records) under the same call flow, so
you don't need to store these events to build reports.

## Checking the signature

Every delivery has the same two headers as the [Call Records Feed](/webhooks/call-records-feed#checking-the-signature):

| Header | Value |
| --- | --- |
| `X-Dwesk-Timestamp` | The time the delivery was signed, in Unix seconds. |
| `X-Dwesk-Signature` | `sha256=` and then the hex HMAC-SHA256 of `<timestamp>.<raw body>`, made with your secret. |

Calculate the signature from the raw body before you parse it, compare in constant time and
reject timestamps more than 5 minutes from your own clock. The `verify` function on the feed
page works here too, with this webhook's secret.

## Handling

```ts
import express from "express";

interface HandoverCallEvent {
  event: "RINGING" | "ANSWERED" | "ENDED";
  callId: string;
  companyId: number;
  extension: string;
  sessionId: string | null;
  customerCli: string;
  callFlowId: number | null;
  dateTime: string;
  result?: "ANSWERED" | "NO_ANSWER" | "REJECTED" | "NOT_SIGNED_IN" | "CUSTOMER_HUNG_UP";
  ringSeconds?: number;
  talkSeconds?: number;
  endedBy?: "CUSTOMER" | "EXTENSION" | null;
}

app.post(
  "/webhooks/dwesk/handover",
  express.raw({ type: "application/json" }),
  (req, res) => {
    const ok = verify(
      req.body,
      req.header("X-Dwesk-Timestamp") ?? "",
      req.header("X-Dwesk-Signature") ?? "",
    );
    if (!ok) return res.sendStatus(401);

    res.sendStatus(200);

    const event = JSON.parse(req.body.toString("utf8")) as HandoverCallEvent;
    if (event.event === "RINGING") void pushCallerCard(event.extension, event.customerCli, event.callId);
    else void saveCallEvent(event);
  },
);
```

Your app also sees the call itself, so it can show the caller's number without waiting for this
webhook. Use the webhook for what only your server knows, like the customer's CRM record, and
match the two with `callId`.

## Reply and retries

Reply with any `2xx` within 5 seconds. We don't read the body.

`RINGING` and `ANSWERED` are sent once and not retried, because a late ringing event is no use
to anyone. `ENDED` is retried 10, 30 and 60 seconds after a failure. Events for one call can
arrive out of order, so sort them by `dateTime`, and use `callId` plus `event` as the key if
you store them.
