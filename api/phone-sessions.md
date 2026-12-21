# Phone Sessions

A phone session holds the details one device needs to sign in to a handed-over extension and
receive its calls. Create one on your server, pass it to your app, refresh it before it
expires and end it when the user logs out. Read [Call Handover](/guide/call-handover) first.

| | |
| --- | --- |
| Base | Gateway. See [Base URLs](/guide/environments). |
| Auth | [API key](/guide/authentication#api-keys) |

::: danger Call these endpoints from your server only
They need your API key, and the response has a SIP password in it. Your app gets the
session from your server, never from the gateway directly.
:::

## Create a session

<div class="endpoint"><span class="method">POST</span><span class="path">/phone/sessions</span></div>

Creates a session for one extension. If the extension already has a session, that session
ends and its device stops getting calls. A call that device is on is not cut off.

### Parameters

| Parameter | In | Required | Type | Description |
| --- | --- | --- | --- | --- |
| `X-Transaction-Id` | Header | Yes | String | Your ID for this request. See [transaction IDs](/guide/authentication#transaction-ids). |
| `extension` | Body | Yes | String | A handed-over extension, from [Phone Extensions](/api/phone-extensions). |
| `deviceLabel` | Body | No | String | Your own name for the device, up to 64 characters. It shows in [Phone Extensions](/api/phone-extensions) so you can tell sessions apart. |

### Request

::: code-group

```bash [cURL]
curl -X POST 'https://gateway.dxesk.cloud/pabx/v1/phone/sessions' \
  -H 'X-API-Key: <YOUR_API_KEY>' \
  -H 'X-Transaction-Id: 7a1d3e9c-4b2f-4c8a-9e6d-1f0b5a7c3d28' \
  -H 'Content-Type: application/json' \
  -d '{ "extension": "2001", "deviceLabel": "Nimal'\''s laptop" }'
```

```ts [TypeScript]
import { randomUUID } from "node:crypto";

interface IceServer {
  urls: string[];
  username: string;
  credential: string;
}

interface PhoneSession {
  sessionId: string;
  extension: string;
  displayName: string;
  sip: {
    websocketUrl: string;
    domain: string;
    uri: string;
    username: string;
    password: string;
  };
  iceServers: IceServer[];
  createdAt: string;
  expiresAt: string;
}

async function createPhoneSession(extension: string, deviceLabel?: string) {
  const res = await fetch(`${process.env.DWESK_GATEWAY_BASE}/phone/sessions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-API-Key": process.env.DWESK_API_KEY!,
      "X-Transaction-Id": randomUUID(),
    },
    body: JSON.stringify({ extension, deviceLabel }),
  });
  if (!res.ok) throw new Error(`phone session ${res.status}`);
  return (await res.json()) as PhoneSession;
}
```

:::

### Success response

`201 Created`

```json
{
  "sessionId": "ps_8fK2mQ7xLp4Vd9Rt",
  "extension": "2001",
  "displayName": "Front desk 1",
  "sip": {
    "websocketUrl": "wss://voice.dxesk.cloud/ws",
    "domain": "voice.dxesk.cloud",
    "uri": "sip:2001_1005@voice.dxesk.cloud",
    "username": "2001_1005",
    "password": "Vq7tLm2pXr9kDs4wHe6n"
  },
  "iceServers": [
    {
      "urls": ["turns:turn.dxesk.cloud:443?transport=tcp"],
      "username": "1766374200:ps_8fK2mQ7xLp4Vd9Rt",
      "credential": "pX0c3Jd8Qm1rT5vZ9bNw2yHk6sE="
    }
  ],
  "createdAt": "2026-12-21T09:30:00+05:30",
  "expiresAt": "2026-12-21T21:30:00+05:30"
}
```

| Field | Type | Description |
| --- | --- | --- |
| `sessionId` | String | The session ID. Use it to refresh or end the session. |
| `extension` | String | The extension this session signs in to. |
| `displayName` | String | The extension's name. Use it as the SIP display name. |
| `sip.websocketUrl` | String | The secure WebSocket URL your SIP library connects to. |
| `sip.domain` | String | The SIP domain. |
| `sip.uri` | String | The SIP address to sign in as. |
| `sip.username` | String | The SIP username for sign-in. |
| `sip.password` | String | The SIP password. It works only for this session. |
| `iceServers` | Array | Pass these to WebRTC as they are, with `iceTransportPolicy: "relay"`. The credentials in them stop working at `expiresAt`. |
| `createdAt` | String | When the session was created. |
| `expiresAt` | String | When the session ends, 12 hours after it was created or last refreshed. |

All times are Sri Lanka time, ISO 8601 with `+05:30`. The hostnames above are examples. Use the
values in the response and don't store them in your app, because they can change.

The SIP password is shown in this response and nowhere else. If you lose it, create a new
session.

## Refresh a session

<div class="endpoint"><span class="method">POST</span><span class="path">/phone/sessions/{sessionId}/refresh</span></div>

Moves `expiresAt` to 12 hours from now and returns new `iceServers`. The SIP details stay the
same, so the app doesn't need to sign in again. Give it the new `iceServers` for its next
call. A call that's already connected keeps working.

You can refresh at any time before `expiresAt`. Refreshing about an hour before is enough.

### Parameters

| Parameter | In | Required | Type | Description |
| --- | --- | --- | --- | --- |
| `X-Transaction-Id` | Header | Yes | String | Your ID for this request. |
| `sessionId` | Path | Yes | String | The session to refresh. |

### Request

```bash
curl -X POST 'https://gateway.dxesk.cloud/pabx/v1/phone/sessions/ps_8fK2mQ7xLp4Vd9Rt/refresh' \
  -H 'X-API-Key: <YOUR_API_KEY>' \
  -H 'X-Transaction-Id: 2e8b6c40-9d1a-4f7e-b3c5-8a0d4e6f1b92'
```

### Success response

`200 OK`

```json
{
  "sessionId": "ps_8fK2mQ7xLp4Vd9Rt",
  "iceServers": [
    {
      "urls": ["turns:turn.dxesk.cloud:443?transport=tcp"],
      "username": "1766417400:ps_8fK2mQ7xLp4Vd9Rt",
      "credential": "Lr4mW8bQ2zYc7tKx1nVd5hGj9sA="
    }
  ],
  "expiresAt": "2026-12-22T08:30:00+05:30"
}
```

The response doesn't include `sip`. It hasn't changed.

## End a session

<div class="endpoint"><span class="method delete">DELETE</span><span class="path">/phone/sessions/{sessionId}</span></div>

Ends the session at once. The device is signed out, stops getting calls, and any call it's on
is cut off. Use this when a user logs out of your app or loses a device.

### Parameters

| Parameter | In | Required | Type | Description |
| --- | --- | --- | --- | --- |
| `X-Transaction-Id` | Header | Yes | String | Your ID for this request. |
| `sessionId` | Path | Yes | String | The session to end. |

### Request

```bash
curl -X DELETE 'https://gateway.dxesk.cloud/pabx/v1/phone/sessions/ps_8fK2mQ7xLp4Vd9Rt' \
  -H 'X-API-Key: <YOUR_API_KEY>' \
  -H 'X-Transaction-Id: 5c3f1a8e-7b2d-4e9a-a6c0-3d8b1f5e7a14'
```

### Success response

`204 No Content`, with no body. Ending a session that has already ended or expired also
returns `204`, so you can safely try again.

## When a session expires

If you don't refresh a session, it ends at `expiresAt`. The device is signed out and calls to
the extension go on to the next step of your call flow. A call that's already connected is
not cut off. To get the extension back, create a new session.

## Error responses

See [Gateway endpoints](/reference/errors#gateway-endpoints) for the error body.

| Status | `code` | Cause |
| --- | --- | --- |
| `400` | `INVALID_PARAMETER` | `extension` is missing, or `deviceLabel` is longer than 64 characters. `message` says which. |
| `400` | `MISSING_TRANSACTION_ID` | `X-Transaction-Id` is missing or empty. |
| `401` | `UNAUTHORIZED` | `X-API-Key` is missing or wrong. |
| `403` | `FEATURE_NOT_ENABLED` | Call handover isn't turned on for your company. |
| `404` | `EXTENSION_NOT_FOUND` | Your company has no extension with this number. |
| `404` | `SESSION_NOT_FOUND` | On refresh: no session with this ID for your company, or it has ended or expired. Create a new one. |
| `409` | `EXTENSION_NOT_HANDED_OVER` | The extension exists but still rings on the Dwesk agent screen. Ask your Dwesk contact to hand it over. |
| `429` | `RATE_LIMITED` | More than 60 requests in a minute. |
