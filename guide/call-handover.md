# Call Handover

Call handover lets your own app answer calls from your Dwesk hotline. Customers keep dialling
the hotline from their phones. Your call flow sends the call to an extension as usual, and if
that extension is handed over, the call rings in your app instead of on the Dwesk agent
screen. Your app can be a web page, a mobile app or a program running on your own server.

Your app answers the call and plays the customer's audio. Dwesk still records the call and
it still appears in your [call records](/api/call-records).

## How it fits together

![How call handover works: your server gets a phone session from the Dwesk API gateway, your app signs in, and calls to your hotline ring in your app while your server gets webhooks](/call-handover.svg)

1. Your app starts, for example when a user opens it. Your server asks the Dwesk API gateway
   for a [phone session](/api/phone-sessions) for the app's extension.
2. Your server passes the session's SIP details to the app, and the app signs in with them.
   From now on the extension rings in the app.
3. A customer dials your hotline. Your call flow (IVR, queue or direct mapping) picks the
   extension, the same as it does today.
4. Dwesk sends a [Handed-Over Call](/webhooks/handover-call) webhook to your server, with the
   caller's number and a call ID.
5. At the same moment the call rings in your app, and your app answers it.

## Terms

| Term | What it means |
| --- | --- |
| Extension | A number inside your company that the call flow can ring, for example `2001`. Dwesk creates extensions for you. |
| Handed-over extension | An extension that rings in your app and not on the Dwesk agent screen. Dwesk sets this up per extension when you ask. |
| Phone session | Sign-in details for one device on one extension. It lasts 12 hours and you can [refresh](/api/phone-sessions#refresh-a-session) it. |
| SIP details | The WebSocket URL, SIP username and password and ICE servers in a phone session. Your app's SIP library needs all of them. |
| Call ID | A unique ID for each call. It's in every webhook for the call and in the `X-Dwesk-Call-Id` header of the incoming call, so you can match the two. |

## What you need

| | |
| --- | --- |
| API key | An [API key](/guide/authentication#getting-a-key) for the gateway. You can use the key you already have. |
| Handed-over extensions | Tell your Dwesk contact which extensions to hand over. [Phone Extensions](/api/phone-extensions) lists the ones you have. |
| Webhook URL | An HTTPS URL on your server for the [Handed-Over Call](/webhooks/handover-call) webhook. We give you a signing secret for it. |
| A WebRTC SIP client | Any SIP library that supports SIP over WebSocket and WebRTC. For example JsSIP or SIP.js in a browser, the same libraries with `react-native-webrtc` in a mobile app, or a WebRTC SIP library for Node.js or Python on a server. |

Your app connects on port 443 only, so it also works on office networks that block other
ports. Desk phones and softphones that use plain SIP over UDP or TCP can't sign in.

## What your app can do

| | |
| --- | --- |
| Receive calls | Yes. Calls to the extension ring in your app. |
| Several calls at once | Yes. Every call to the extension is sent to your app, even while it's on another call. Each one arrives as a separate SIP call with its own call ID. |
| Answer, reject, hang up | Yes. |
| Use the audio | Yes. The customer's audio is a normal WebRTC audio track. Your app can play it, record it or process it, and the audio it sends back is what the customer hears. |
| Hold and mute | Yes, on your side. Hold and mute are done in your app. |
| Make calls | No. A handed-over extension can only receive calls. If your app tries to call out, it gets SIP `403 Forbidden`. |
| Transfer or conference | Yes, with keypad tones. See [Transfer and conference](#transfer-and-conference). To send a call on to the next step of your call flow without answering, reject it. |
| Video | No. Audio only. |

## Transfer and conference

Your app transfers a call, or brings another extension into it, by sending keypad tones on the
answered call. The PBX reads the tones and connects the other extension. This works on calls
that your call flow put through to the extension with Connect Agent, which show as
`CONNECT_DIAL` in your [call records](/api/call-records#call-types).

| To | Send | Example |
| --- | --- | --- |
| Transfer the call to another extension | `0`, the extension, then `#` | `02005#` |
| Add another extension to the call (conference) | `1`, the extension, then `#` | `12005#` |

On a transfer, the PBX rings the other extension and the customer moves to it. Your app's side
of the call then ends. On a conference, the other extension joins and all three of you stay on
the call.

The other extension must belong to one of your Dwesk agents, and that agent must be free. If
the agent is busy or on another call, your app hears a busy message and the call stays with
your app. If no agent has that extension, nothing happens.

Send the tones inside the audio stream (RFC 4733), the way WebRTC's `RTCDTMFSender` does. In
JsSIP that is:

```ts
session.sendDTMF("02005#", { transportType: "RFC2833", duration: 160, interToneGap: 50 });
```

::: warning Send only these sequences during a call
While the call is connected, the PBX reads every keypad tone your app sends. Tones that don't
start with `0` or `1` are taken as other input for your call flow, and a long run of them can
end the call. Don't send keypad tones for anything else.
:::

The transfer or conference shows up in your call records and IVR reports the same way as one
made by a Dwesk agent.

## Building it

### 1. Get a session on your server

Your server calls the gateway with the API key. Never call the gateway from the app itself,
because then the API key would be in your app, and anyone who has the app could read it.

```ts
import { randomUUID } from "node:crypto";

async function createPhoneSession(extension: string, deviceLabel: string) {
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

If a person signs in to your app, check that they are allowed to use that extension before you
create the session.
Dwesk doesn't know your users. It only knows that a request with your API key asked for
extension `2001`.

### 2. Hand the details to your app

Send the session to your app over your own signed-in connection, and keep it in memory only.
Don't save the password in local storage or in a log.

### 3. Sign in and answer calls

This example uses JsSIP in a browser:

```ts
import JsSIP from "jssip";

const s: PhoneSession = await fetch("/api/my-phone-session").then((r) => r.json());

const ua = new JsSIP.UA({
  sockets: [new JsSIP.WebSocketInterface(s.sip.websocketUrl)],
  uri: s.sip.uri,
  authorization_user: s.sip.username,
  password: s.sip.password,
  display_name: s.displayName,
  register: true,
});

ua.on("newRTCSession", ({ session, originator, request }) => {
  if (originator !== "remote") return;

  showIncomingCall({
    callId: request.getHeader("X-Dwesk-Call-Id"),
    from: session.remote_identity.uri.user,
    answer: () =>
      session.answer({
        mediaConstraints: { audio: true, video: false },
        pcConfig: { iceServers: s.iceServers, iceTransportPolicy: "relay" },
      }),
    reject: () => session.terminate({ status_code: 486 }),
  });

  session.on("confirmed", () => {
    const tracks = session.connection.getReceivers().map((r) => r.track);
    speaker.srcObject = new MediaStream(tracks);
  });
});

ua.start();
```

::: warning Use the ICE servers we send
Pass `iceServers` from the session when you answer, and set `iceTransportPolicy` to
`"relay"`. Audio only goes through those servers. If you leave them out or use your own,
the call connects but nobody can hear anything.
:::

### 4. Keep the session alive

A session lasts 12 hours. Before `expiresAt`, call
[refresh](/api/phone-sessions#refresh-a-session) from your server and give the app the new
`iceServers`. The SIP password stays the same, so the app stays signed in.

When the user logs out of your app, [end the session](/api/phone-sessions#end-a-session).

### 5. Listen for webhooks

The [Handed-Over Call](/webhooks/handover-call) webhook tells your server about every call to
a handed-over extension: when it rings, when someone answers it and how it ended. Use it to
look the caller up in your CRM, and to see calls that rang while nobody was signed in.

## When nobody answers

If no device is signed in to the extension, or nobody answers before the ring time runs out,
the call doesn't stay with your app. It goes on to the next step of your call flow, the same
as when a Dwesk agent doesn't answer. The `ENDED` webhook tells you which of these happened.

## One device per extension

Only one device can be signed in to an extension at a time. When you create a new session for
an extension, the old session ends and its device stops getting calls. If two of your users
share an extension, decide on your side who has it.

## Security

| Risk | What to do |
| --- | --- |
| API key leaks | Keep it on your server only. See [Looking after your key](/guide/authentication#looking-after-your-key). |
| Session password leaks | It only signs in to one extension, it can only receive calls, and it stops working when the session ends or expires. End the session straight away if a device is lost. |
| Someone fakes a webhook | Check the signature on every delivery. See [Checking the signature](/webhooks/handover-call#checking-the-signature). |
| Wrong user gets an extension | Check on your server that the user may use the extension before you create a session. |

## Testing

There is no test environment. Ask your Dwesk contact to hand over one spare extension and
point a test call flow at it. Then sign in from your app and call your hotline from your own
mobile.
