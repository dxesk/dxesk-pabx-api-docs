# Answer Calls in Your App

An agent's calls can ring in your own app instead of the Dwesk phone. Your app shows who is
calling, and the agent answers and talks there.

If SIP and ICE servers mean nothing to you yet, read
[How Calls Reach Your App](/guide/how-calls-reach-your-app) first. It's short.

The example here is a web page in TypeScript with SIP.js. You can build the same in any language: the
steps and the login stay the same, and only the code in steps 3 and 4 changes.
[Choosing a library](/guide/how-calls-reach-your-app#choosing-a-library) lists what yours must support.

There are four steps:

1. Turn it on for an agent.
2. Your server asks Dwesk for the agent's phone login.
3. Your app connects with that login.
4. A call comes in and the agent answers.

## Before you start

| You need | Where it comes from |
| --- | --- |
| An API key with the `phone:connect` scope | [Getting a key](/guide/authentication#getting-a-key) |
| The agent's ID | Your company admin or your Dwesk contact |
| For a web app, a page on `https` | Browsers don't allow the microphone without it |
| A SIP library that supports WebRTC | The example uses [SIP.js](https://sipjs.com). [Other languages](/guide/how-calls-reach-your-app#choosing-a-library) |

To follow the example:

```bash
npm install sip.js
```

## 1. Turn it on

Ask your Dwesk contact to turn on **Calls ring in the client's app** for the agent. Start with one
agent. The others keep using the Dwesk phone until you turn them on too.

The agent's phone in Dwesk stops ringing from then on. They can still use the rest of Dwesk.

## 2. Get the login on your server

The API key has to stay on your server. Your app asks your server for the login, and your server asks
Dwesk.

```ts
import { randomUUID } from "node:crypto";

export async function phoneLogin(agentId: number) {
  const res = await fetch(`${process.env.DWESK_API_BASE}/agents/${agentId}/phone-login`, {
    headers: {
      "X-API-Key": process.env.DWESK_API_KEY!,
      "X-Transaction-Id": randomUUID(),
    },
  });
  if (!res.ok) throw new Error(`phone-login ${res.status}: ${await res.text()}`);
  return res.json();
}
```

Before you return it, check that the person who asks is signed in to your app and really is that
agent. [Phone Login](/api/phone-login) describes every field.

## 3. Connect and answer

Save this as `phone.ts`. It's a complete phone for the browser, and you can use it unchanged.

It connects to `webSocketUrl` with the agent's login and registers, so Dwesk knows where to send the
agent's calls. Your page hears about it when a call rings, is answered or ends. The customer's voice
plays in the `<audio>` element you pass in. If the network drops, the phone reconnects by itself.

```ts
import { Invitation, Registerer, SessionState, UserAgent, Web } from "sip.js";

export interface PhoneLogin {
  displayName: string;
  webSocketUrl: string;
  domain: string;
  username: string;
  password: string;
  iceServers: RTCIceServer[];
}

export interface PhoneEvents {
  onReady(): void;
  onOffline(): void;
  onRinging(caller: string): void;
  onAnswered(): void;
  onEnded(): void;
  onLoginRefused(): void;
}

export async function startPhone(login: PhoneLogin, audio: HTMLAudioElement, events: PhoneEvents) {
  let call: Invitation | undefined;
  let stopped = false;
  let reconnecting = false;

  const userAgent = new UserAgent({
    uri: UserAgent.makeURI(`sip:${login.username}@${login.domain}`),
    authorizationUsername: login.username,
    authorizationPassword: login.password,
    displayName: login.displayName,
    transportOptions: { server: login.webSocketUrl, keepAliveInterval: 30 },
    sessionDescriptionHandlerFactoryOptions: {
      peerConnectionConfiguration: {
        iceServers: login.iceServers,
        iceTransportPolicy: "relay",
      },
    },
    delegate: {
      onDisconnect() {
        if (stopped) return;
        events.onOffline();
        void reconnect();
      },
      onInvite(invitation) {
        if (call) {
          void invitation.reject({ statusCode: 486 });
          return;
        }
        call = invitation;
        invitation.stateChange.addListener((state) => {
          if (state === SessionState.Established) {
            const media = invitation.sessionDescriptionHandler as Web.SessionDescriptionHandler;
            audio.srcObject = media.remoteMediaStream;
            void audio.play();
            events.onAnswered();
          }
          if (state === SessionState.Terminated) {
            call = undefined;
            audio.srcObject = null;
            events.onEnded();
          }
        });
        events.onRinging(invitation.remoteIdentity.uri.user ?? "Unknown");
      },
    },
  });

  const registerer = new Registerer(userAgent, { expires: 300 });

  async function register() {
    await registerer.register({
      requestDelegate: {
        onAccept: () => {
          if (!call) events.onReady();
        },
        onReject: () => events.onLoginRefused(),
      },
    });
  }

  async function reconnect() {
    if (reconnecting) return;
    reconnecting = true;
    for (let wait = 1000; !stopped; wait = Math.min(wait * 2, 30_000)) {
      await new Promise((resolve) => setTimeout(resolve, wait));
      if (stopped) break;
      try {
        await userAgent.reconnect();
        await register();
        break;
      } catch {
        continue;
      }
    }
    reconnecting = false;
  }

  await userAgent.start();
  await register();

  return {
    async answer() {
      await call?.accept({
        sessionDescriptionHandlerOptions: { constraints: { audio: true, video: false } },
      });
    },
    async hangUp() {
      if (!call) return;
      if (call.state === SessionState.Established) await call.bye();
      else await call.reject();
    },
    mute(muted: boolean) {
      if (call?.state !== SessionState.Established) return;
      const media = call.sessionDescriptionHandler as Web.SessionDescriptionHandler;
      media.enableSenderTracks(!muted);
    },
    pressKeys(keys: string) {
      if (call?.state !== SessionState.Established) return false;
      const media = call.sessionDescriptionHandler as Web.SessionDescriptionHandler;
      return media.sendDtmf(keys);
    },
    async stop() {
      stopped = true;
      await registerer.unregister();
      await userAgent.stop();
    },
  };
}
```

The parts you may want to change:

| In the code | What it does |
| --- | --- |
| `iceServers`, `iceTransportPolicy: "relay"` | Sends the sound through the [relay servers](/guide/how-calls-reach-your-app#what-are-ice-servers) from the login. Keep both as they are. |
| `onInvite` | Runs when a call comes in. If the agent is already in a call, the second one gets a busy answer (`486`). |
| `invitation.remoteIdentity.uri.user` | The number that is calling. Use it to look up the customer in your own system. |
| `constraints: { audio: true, video: false }` | Asks the browser for the microphone, not the camera. |
| `pressKeys` | Sends key presses during a call. The agent needs them to [transfer a call or add a colleague](#transfer-a-call-or-add-a-colleague). |
| `expires: 300` | Repeats the registration within 5 minutes, so Dwesk knows the page is still open. |

## 4. Add your buttons

```html
<p id="status">Connecting</p>
<button id="answer">Answer</button>
<button id="mute">Mute</button>
<button id="hang-up">Hang up</button>
<audio id="call-audio" autoplay></audio>
```

```ts
import { startPhone } from "./phone";

const status = document.querySelector<HTMLParagraphElement>("#status")!;
const audio = document.querySelector<HTMLAudioElement>("#call-audio")!;

const login = await (await fetch("/my-phone-login")).json();

let muted = false;

const phone = await startPhone(login, audio, {
  onReady: () => (status.textContent = "Ready"),
  onOffline: () => (status.textContent = "No connection, trying again"),
  onRinging: (caller) => (status.textContent = `${caller} is calling`),
  onAnswered: () => {
    muted = false;
    status.textContent = "In a call";
  },
  onEnded: () => (status.textContent = "Ready"),
  onLoginRefused: () => (status.textContent = "Can't connect, get a new login"),
});

document.querySelector("#mute")!.addEventListener("click", () => {
  muted = !muted;
  phone.mute(muted);
});
document.querySelector("#answer")!.addEventListener("click", () => phone.answer());
document.querySelector("#hang-up")!.addEventListener("click", () => phone.hangUp());
```

`/my-phone-login` is the address on **your** server that returns the login from step 2.

To test it, call your hotline. When the call reaches that agent, your page shows the number. Click
**Answer** and talk.

## Transfer a call or add a colleague

When a call came to the agent through **Connect Agent** in your call flow, the agent can pass it to a
colleague or bring one into the call. Your app only sends key presses, and Dwesk does the rest.

| Keys | What happens | Example for extension `205` |
| --- | --- | --- |
| `0`, the extension, `#` | **Transfer.** The agent's call ends. The customer waits while the colleague's phone rings. | `0205#` |
| `1`, the extension, `#` | **Conference.** The agent and the customer hear hold music while the colleague's phone rings, then all three can talk. | `1205#` |

With the phone from step 3, that is one line for each:

```ts
const transfer = (extension: string) => phone.pressKeys(`0${extension}#`);
const addColleague = (extension: string) => phone.pressKeys(`1${extension}#`);
```

The extension must belong to an agent of your company. If that agent is busy, your agent hears a
message instead.

In another language, look for "DTMF" in your library. Send the keys as RTP events (RFC 4733), one
after the other.

## Good to know

- Your app can't start a call to a customer or a colleague. During a call the agent can still
  [transfer it or add a colleague](#transfer-a-call-or-add-a-colleague).
- An agent can use one tab at a time. If they open your app in a second tab, that one takes over and
  the first stops ringing.
- Calls can't ring in your app while it's closed.
- Get a new login each time the app starts, and again if the login is refused. The password changes
  when someone turns the setting off and on.
- The ringtone is yours to play. Start it in `onRinging` and stop it in `onAnswered` and `onEnded`.
  Browsers only play sound after the agent has clicked something on the page.

## If something doesn't work

| What you see | What to check |
| --- | --- |
| `403` from Dwesk | The key needs the `phone:connect` scope. |
| `409` from Dwesk | The setting is still off for this agent. |
| Can't connect | Your network must allow secure WebSocket (`wss`) connections to the address and port in `webSocketUrl`. |
| It rings, but there is no sound | Pass `iceServers` exactly as you got it, and allow the microphone in the browser. |
| It stopped ringing | Look for a second tab or device signed in as the same agent. |
