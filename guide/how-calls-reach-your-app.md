# How Calls Reach Your App

You can [answer calls in your app](/guide/answer-calls-in-your-app) without a telecom background. Your
app needs a login and two connections, and a library does most of the work. The app can be a web page,
a mobile app or a desktop program, in any language.

## Two connections

Your app has one connection for messages, such as "a call is coming" or "the agent answered", and
another for sound.

<img src="/browser-call.png" width="1536" height="415" alt="Your app has two connections to the Dwesk phone server. Messages go straight there over a WebSocket that is always open. Sound goes through a relay server over WebRTC, only during a call. The phone server is connected to the customer by a normal phone call.">

The message connection opens with your app and stays open, so a call can reach the agent at any
moment. The sound connection only exists during a call: it starts when the agent answers and closes
when someone hangs up.

A SIP library runs both of them. You give it the login you got from Dwesk, and it calls your code
when the phone rings. In JavaScript you can use [SIP.js](https://sipjs.com), which our
[example](/guide/answer-calls-in-your-app) is written with. For other languages, see
[Choosing a library](#choosing-a-library).

## Who does what

| Dwesk | The SIP library | Your app |
| --- | --- | --- |
| Takes the customer's call | Connects to Dwesk and stays connected | Gets the login from your server |
| Plays the menu and runs the queue | Tells you when a call comes in | Shows who is calling, and plays a ringtone |
| Chooses the agent and rings their app | Uses the microphone and connects the sound | Has the Answer, Mute and Hang up buttons |

## Words in the code and the docs

| Word | What it means | Compare it to |
| --- | --- | --- |
| SIP | The messages phones use to say "ringing", "answered" and "hung up". | HTTP, but for calls |
| WebSocket (`wss://`) | The open connection those messages travel on. | A chat connection |
| Register | Your app tells Dwesk "this agent is here, send the calls to me". The library repeats it every few minutes. | Signing in |
| WebRTC | The standard for sending live sound safely. Browsers have it built in. | A video call in the browser |
| ICE servers | The servers that help the sound get through. See [below](#what-are-ice-servers). | A meeting point both sides can reach |
| INVITE | The message that says a call is coming in. You accept it or reject it. | A ringing phone |

## What are ICE servers?

Most agents sit behind an office router or firewall, which often stops an app from sending sound
straight to a phone server. The way around it is a server in the middle that both sides can reach.
Your app sends the agent's voice there and it goes on to Dwesk. The customer's voice comes back the
same way. This kind of server is called a TURN server, or a relay.

`iceServers` in the [phone login](/api/phone-login) is the list of those servers, with a username and
password for them:

```json
"iceServers": [
  {
    "urls": ["turns:turn.example.com:443?transport=tcp"],
    "username": "example",
    "credential": "example"
  }
]
```

We run these servers. Your only job is to pass the list to your library exactly as you got it. Most
libraries have a setting called `iceServers` or "ICE servers" for this. The name comes from ICE, the
method both sides use to try the possible routes and pick one that works.

::: tip It rings, but nobody hears anything?
The messages are getting through and the sound isn't. Check `iceServers` and the microphone permission
first.
:::

## Choosing a library

Any language works if its library can do all of this:

| It must support | Because |
| --- | --- |
| SIP over secure WebSocket (`wss`) | That is how the messages reach us. Plain SIP over UDP or TCP doesn't work with this login. |
| WebRTC sound: ICE, and encryption with DTLS-SRTP | The phone server only accepts sound sent this way. |
| TURN over TLS (`turns:`) | The sound goes through our relay servers. |
| Opus, or G.711 (also called PCMU and PCMA) | These are the sound formats we use. |
| Key presses (DTMF, RFC 4733) | Only if your agents [transfer calls or add a colleague](/guide/answer-calls-in-your-app#transfer-a-call-or-add-a-colleague). |

Browser libraries such as SIP.js get everything except the first from the browser. Outside a browser you often need
two libraries, one for SIP and one for WebRTC, so check this list before you pick them.

## One call, step by step

| | What happens | In SIP.js, for example |
| --- | --- | --- |
| 1 | The app opens. It gets the login from your server and connects to Dwesk. | `userAgent.start()` |
| 2 | The app tells Dwesk the agent is here. Now calls can reach it. | `registerer.register()` |
| 3 | A customer calls your hotline, and Dwesk chooses this agent. | |
| 4 | Dwesk tells the app. You show the caller and play a ringtone. | `onInvite` |
| 5 | The agent clicks **Answer**. The browser or phone asks to use the microphone the first time. | `invitation.accept()` |
| 6 | The sound connects through the relay, and they talk. | State `Established` |
| 7 | One of them hangs up. | State `Terminated` |
| 8 | The app goes back to waiting for the next call. | |

If the agent doesn't answer, or the customer hangs up first, the call goes from step 4 straight to
step 7.

## The states of a call

Every call has a state, and you can use it to decide which buttons to show. The names below are the
ones in SIP.js. Other libraries have the same states with slightly different names.

| State | What it means | What to show |
| --- | --- | --- |
| `Initial` | The call is ringing. | The caller, **Answer** and **Reject** |
| `Establishing` | The agent clicked Answer, and the sound is connecting. | "Connecting" |
| `Established` | They can talk. | A timer, **Mute** and **Hang up** |
| `Terminated` | The call is over, whoever ended it. | Back to "Ready" |

The full code is in [Answer Calls in Your App](/guide/answer-calls-in-your-app).
