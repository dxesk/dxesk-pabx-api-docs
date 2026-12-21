# Phone Extensions

List your company's handed-over extensions, and see which ones have a device signed in. Read
[Call Handover](/guide/call-handover) first.

<div class="endpoint"><span class="method get">GET</span><span class="path">/phone/extensions</span></div>

| | |
| --- | --- |
| Base | Gateway. See [Base URLs](/guide/environments). |
| Auth | [API key](/guide/authentication#api-keys) |

Only handed-over extensions are listed. Extensions that still ring on the Dwesk agent screen
aren't. To hand over an extension, or give one back, ask your Dwesk contact.

## Parameters

| Parameter | In | Required | Type | Description |
| --- | --- | --- | --- | --- |
| `X-Transaction-Id` | Header | Yes | String | Your ID for this request. See [transaction IDs](/guide/authentication#transaction-ids). |

## Request

::: code-group

```bash [cURL]
curl 'https://gateway.dxesk.cloud/pabx/v1/phone/extensions' \
  -H 'X-API-Key: <YOUR_API_KEY>' \
  -H 'X-Transaction-Id: 0c9e4a71-2b6f-4d0e-8f3a-5e1d7c2b9a40'
```

```ts [TypeScript]
import { randomUUID } from "node:crypto";

interface PhoneExtension {
  extension: string;
  name: string;
  signedIn: boolean;
  session: {
    sessionId: string;
    deviceLabel: string | null;
    expiresAt: string;
  } | null;
}

const res = await fetch(`${process.env.DWESK_GATEWAY_BASE}/phone/extensions`, {
  headers: {
    "X-API-Key": process.env.DWESK_API_KEY!,
    "X-Transaction-Id": randomUUID(),
  },
});
const { extensions } = (await res.json()) as { extensions: PhoneExtension[] };
```

:::

## Success response

`200 OK`

```json
{
  "extensions": [
    {
      "extension": "2001",
      "name": "Front desk 1",
      "signedIn": true,
      "session": {
        "sessionId": "ps_8fK2mQ7xLp4Vd9Rt",
        "deviceLabel": "Nimal's laptop",
        "expiresAt": "2026-12-21T21:30:00+05:30"
      }
    },
    {
      "extension": "2002",
      "name": "Front desk 2",
      "signedIn": false,
      "session": null
    }
  ]
}
```

| Field | Type | Description |
| --- | --- | --- |
| `extensions` | Array | Every handed-over extension in your company, sorted by `extension`. Empty if you have none. |
| `extension` | String | The extension number. Send it when you [create a session](/api/phone-sessions#create-a-session). |
| `name` | String | The name your Dwesk contact gave the extension. Your app can show it as the caller ID name. |
| `signedIn` | Boolean | `true` if a device is signed in right now and will get calls. |
| `session` | Object \| null | The extension's current session, or `null` if it has none. |
| `session.sessionId` | String | The session ID. |
| `session.deviceLabel` | String \| null | The label you sent when you created the session. |
| `session.expiresAt` | String | When the session ends unless you refresh it. |

All times are Sri Lanka time, ISO 8601 with `+05:30`.

An extension can have a session while `signedIn` is `false`. That happens when the app has the
details but isn't connected, for example because the browser tab is closed or the phone has no
network. Calls to it go on to the next step of your call flow.

## Error responses

See [Gateway endpoints](/reference/errors#gateway-endpoints) for the error body.

| Status | `code` | Cause |
| --- | --- | --- |
| `401` | `UNAUTHORIZED` | `X-API-Key` is missing or wrong. |
| `403` | `FEATURE_NOT_ENABLED` | Call handover isn't turned on for your company. |
| `429` | `RATE_LIMITED` | More than 60 requests in a minute. |
