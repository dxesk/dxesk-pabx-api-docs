# Outbound Call End Webhook

Sent when a call you scheduled with [`POST /outbound-calls`](/api/outbound-call) finishes.
This is where a campaign or survey reports its outcome, and for surveys it also reports
every key the customer pressed.

| | |
| --- | --- |
| Direction | Dwesk → your system |
| Method | `POST` |
| Content-Type | `application/json` |

## Payload

| Field | Type | Description |
| --- | --- | --- |
| `customerCli` | String | The number that was called. |
| `callStatus` | String | `SUCCESS` or `FAILED`. |
| `answeredTime` | String | When the customer answered. Left out when they didn't. |
| `endTime` | String | When the call ended. |
| `transactionId` | String | The `X-Transaction-Id` you scheduled the call with. |
| `surveySummary` | String | *Survey only.* Human-readable summary of the inputs. Left out when there is nothing to report. |
| `surveyInteractions` | Array | *Survey only.* Ordered list of what the customer pressed. Left out when nothing was recorded. |
| `surveyInteractions[].step` | Number | Position in the survey sequence. |
| `surveyInteractions[].input` | String | The key pressed, valid or not, or `t` for a timeout. |

### CAMPAIGN

```json
{
  "customerCli": "0771234567",
  "answeredTime": "2026-09-17 10:44:20",
  "endTime": "2026-09-17 10:45:30",
  "transactionId": "3f2b8c1e-6d4a-4f9b-9a7e-2c5d8e1f0a64",
  "callStatus": "SUCCESS"
}
```

### SURVEY

```json
{
  "customerCli": "0771234567",
  "answeredTime": "2026-09-17 10:44:20",
  "endTime": "2026-09-17 10:45:30",
  "transactionId": "8a1d2f60-3f1c-4a52-b7de-5a0c6e9b7711",
  "callStatus": "SUCCESS",
  "surveySummary": "MENU_PROMPT played user pressed valid input: 4",
  "surveyInteractions": [
    { "step": 1, "input": "t" },
    { "step": 2, "input": "4" }
  ]
}
```

::: warning The field is callStatus, not status
Every other call-end event names this field `status`. This one names it `callStatus`, and
its success value is `SUCCESS` rather than `ANSWERED`. A parser shared across webhook
types has to handle both.
:::

## Handling

```ts
interface SurveyInteraction {
  step: number;
  input: string;
}

interface OutboundCallEndWebhook {
  customerCli: string;
  callStatus: "SUCCESS" | "FAILED";
  answeredTime?: string;
  endTime: string;
  transactionId: string;
  surveySummary?: string;
  surveyInteractions?: SurveyInteraction[];
}

app.post("/webhooks/dwesk/outbound-end", async (req, res) => {
  const event = req.body as OutboundCallEndWebhook;

  res.sendStatus(200);

  await db.outboundCall.upsert({
    where: { transactionId: event.transactionId },
    create: {
      transactionId: event.transactionId,
      number: event.customerCli,
      outcome: event.callStatus,
      answeredAt: event.answeredTime
        ? new Date(event.answeredTime.replace(" ", "T") + "+05:30")
        : null,
      endedAt: new Date(event.endTime.replace(" ", "T") + "+05:30"),
      responses: event.surveyInteractions ?? [],
    },
    update: { outcome: event.callStatus },
  });
});
```

## Reading survey results

`surveyInteractions` is ordered by `step`. An `input` of `t` means the customer pressed
nothing before the timeout. The prompt then plays again, so a customer who stays silent
gives several `t` steps:

```ts
function lastAnswer(event: OutboundCallEndWebhook): string | null {
  const answers = (event.surveyInteractions ?? []).filter(
    (i) => i.input !== "t",
  );

  return answers.at(-1)?.input ?? null;
}
```

Read `surveyInteractions` rather than parsing `surveySummary`. The summary is free text
written for humans, and its wording is not a stable contract.

::: tip Missed a webhook?
[`GET /outbound-calls`](/api/outbound-call#results) returns the same outcome for any call you
scheduled.
:::

::: tip Match against what you scheduled
The webhook does not repeat `type`, `contentId` or `contents`. Look those up from
your own record keyed on `transactionId` to know whether a given `input` meant "yes",
"interested", or something else.
:::

## Response

Return `2xx`. `400`, `500`, and `503` are retried using the retry settings stored for your
company.
