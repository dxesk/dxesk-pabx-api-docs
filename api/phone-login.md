# Phone Login

Get the phone login of one agent, so your own app can answer that agent's calls. New to this? Read
[Answer Calls in Your App](/guide/answer-calls-in-your-app) first.

You need an [API key](/guide/authentication#getting-a-key) with the `phone:connect` scope, and the
agent must have **Calls ring in the client's app** turned on in Dwesk Admin.

## Get a login

<div class="endpoint"><span class="method get">GET</span><span class="path">/agents/{agentId}/phone-login</span></div>

### Parameters

| Parameter | In | Required | Type | Description |
| --- | --- | --- | --- | --- |
| `agentId` | Path | Yes | Integer | The agent's ID in Dwesk. |

### Request

::: code-group

```bash [cURL]
curl 'https://pabx.dwesk.cloud/gateway/v1/agents/318/phone-login' \
  -H 'X-API-Key: <YOUR_API_KEY>' \
  -H 'X-Transaction-Id: 3f2b8c1e-6d4a-4f9b-9a7e-2c5d8e1f0a64'
```

```ts [TypeScript]
import { randomUUID } from "node:crypto";

async function phoneLogin(agentId: number): Promise<PhoneLogin> {
  const res = await fetch(`${process.env.DWESK_API_BASE}/agents/${agentId}/phone-login`, {
    headers: {
      "X-API-Key": process.env.DWESK_API_KEY!,
      "X-Transaction-Id": randomUUID(),
    },
  });
  if (!res.ok) throw new Error(`phone-login ${res.status}: ${await res.text()}`);

  return (await res.json()) as PhoneLogin;
}
```

:::

`PhoneLogin` is in [Types](/reference/types#phone-login).

### Success response

`200 OK`

```json
{
  "agentId": 318,
  "displayName": "Nimal Perera",
  "extension": "2000",
  "webSocketUrl": "wss://phone.example.com/ws",
  "domain": "phone.example.com",
  "username": "2000_10042",
  "password": "sQ7xLm2pVr9tKd4w",
  "iceServers": [
    {
      "urls": ["turns:turn.example.com:443?transport=tcp"],
      "username": "example",
      "credential": "example"
    }
  ]
}
```

| Field | Type | Description |
| --- | --- | --- |
| `agentId` | Number | The agent you asked for. |
| `displayName` | String | The agent's name. |
| `extension` | String | The agent's short number. |
| `webSocketUrl` | String | Where your app connects. |
| `domain` | String | The SIP domain. The agent's SIP address is `username@domain`. |
| `username` | String | The SIP username. |
| `password` | String | The SIP password. |
| `iceServers` | Array | The servers that carry the call audio. Pass the list to your SIP or WebRTC library as it is. [What are ICE servers?](/guide/how-calls-reach-your-app#what-are-ice-servers) |

::: warning Treat this like a password
Send it only to the signed-in agent's own app. Don't save it or write it to a log. Ask for it again
each time the app starts.
:::

### Error responses

| Status | `code` | Why |
| --- | --- | --- |
| `403` | `INSUFFICIENT_SCOPE` | The key doesn't have `phone:connect`. |
| `404` | `AGENT_NOT_FOUND` | Your company has no agent with this ID. |
| `409` | `PHONE_NOT_AVAILABLE` | **Calls ring in the client's app** is off for this agent, so the calls still ring in Dwesk. |

[Error Codes](/reference/errors) has the errors every endpoint can return.
