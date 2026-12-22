# Quickstart

Place your first outbound call in three steps. You need:

- an [API key](/guide/authentication#getting-a-key) with the `contents:write` and `calls:send` scopes
- the `serviceId` of one of your call flows
- the Dwesk ID of an agent who may add content

Your Dwesk contact can give you all three. Set them up once:

```bash
export DWESK_API_BASE=https://pabx.dwesk.cloud/gateway/v1
export DWESK_API_KEY=dxk_...
```

## 1. Upload an audio prompt

The file must be A-law or mu-law WAV, 8-bit, 8 kHz, mono. This turns any audio file into one:

```bash
ffmpeg -i welcome.mp3 -ar 8000 -ac 1 -acodec pcm_mulaw welcome.wav
```

Then upload it:

```bash
curl -X POST "$DWESK_API_BASE/contents" \
  -H "X-API-Key: $DWESK_API_KEY" \
  -H "X-Transaction-Id: $(uuidgen)" \
  -F 'file=@./welcome.wav;type=audio/wav' \
  -F 'meta={"serviceId": "<YOUR_SERVICE_ID>", "agentId": <YOUR_AGENT_ID>};type=application/json'
```

```json
{ "contentId": 40010, "serviceId": "10042.1.1999.2000", "agentId": 1234 }
```

Keep the `contentId`. You can use it for as many calls as you like.

## 2. Schedule a call

Use your own number, a start time a few minutes from now, and the `contentId` from step 1:

```bash
curl -X POST "$DWESK_API_BASE/outbound-calls" \
  -H "X-API-Key: $DWESK_API_KEY" \
  -H 'X-Transaction-Id: my-first-call-1' \
  -H 'Content-Type: application/json' \
  -d '{
    "type": "CAMPAIGN",
    "toNumber": "0771234567",
    "startTime": "2026-12-28T11:00:00+05:30",
    "serviceId": "<YOUR_SERVICE_ID>",
    "contentId": 40010
  }'
```

```json
{
  "callId": 48213,
  "campaignId": 57120,
  "type": "CAMPAIGN",
  "toNumber": "0771234567",
  "startTime": "2026-12-28T11:00:00+05:30"
}
```

::: tip "is not on the phone system yet"
If you get this error for `contentId`, the new prompt is still on its way to the phone system. Wait a
minute and send the request again.
:::

## 3. See how it went

The response says the call is scheduled. Once your phone has rung, ask for the result with the
transaction ID from step 2:

```bash
curl "$DWESK_API_BASE/outbound-calls?transactionId=my-first-call-1" \
  -H "X-API-Key: $DWESK_API_KEY" \
  -H "X-Transaction-Id: $(uuidgen)"
```

```json
{
  "items": [
    {
      "callId": 48213,
      "transactionId": "my-first-call-1",
      "campaignId": 57120,
      "type": "CAMPAIGN",
      "toNumber": "0771234567",
      "status": "ANSWERED",
      "reason": "SUCCESS",
      "pressedKeys": [],
      "scheduledTime": "2026-12-28T11:00:00+05:30",
      "answeredTime": "2026-12-28T11:00:12+05:30",
      "endTime": "2026-12-28T11:00:41+05:30"
    }
  ],
  "nextCursor": null,
  "hasMore": false
}
```

When you schedule many calls, don't ask for each one. Have Dwesk tell your server when a call ends,
with the [Outbound Call End webhook](/webhooks/outbound-call-end).

## Where to go next

- [Outbound Calls](/api/outbound-call) for surveys, where the customer presses keys
- [Queue Number Upload](/api/queue-upload) to call a whole list and connect people to agents
- [TypeScript Setup](/guide/typescript) for a small helper you can copy
- [Webhooks](/webhooks/) to receive events on your server
