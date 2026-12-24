# Overview

The Dwesk PABX API lets your own system work with the PABX platform over HTTP, whether
that system is a CRM, a dialler front end or a campaign scheduler. Every endpoint lives on one
[base URL](/guide/environments) and uses the same [API key authentication](/guide/authentication).
There is no SDK to install and no session to keep alive.

## What you can do

| Capability | Endpoint |
| --- | --- |
| Schedule a campaign or survey call | [`POST /outbound-calls`](/api/outbound-call) |
| See how your outbound calls went | [`GET /outbound-calls`](/api/outbound-call#results) |
| Upload a CSV of numbers into a dialler queue | [`POST /queue-uploads`](/api/queue-upload) |
| Upload a WAV prompt | [`POST /contents`](/api/content-upload) |
| Send a customer's calls to one agent | [`POST /direct-mappings`](/api/direct-mapping) |
| Export call recordings for a date range | [`POST /recording-exports`](/api/recordings) |
| Find a customer's calls and their recordings | [`GET /customer-calls`](/api/customer-calls) |
| Get the calls behind the PBX dashboard, to build your own | [`GET /call-records`](/api/call-records) |
| Check your stored totals against Dwesk's | [`GET /call-records/counts`](/api/call-record-counts) |
| List the calls through an IVR flow, with recording links | [`GET /ivr/call-summary`](/api/ivr-call-summary) |
| Download one IVR call recording | [`GET /ivr/recordings/{kind}/{id}`](/api/ivr-recordings) |
| Get an IVR flow or agent report as CSV | [`GET /ivr/reports`](/api/ivr-reports) |
| Answer an agent's calls in your own app | [`GET /agents/{agentId}/phone-login`](/api/phone-login) |

The platform also sends [webhooks](/webhooks/) to your server: when a call arrives, just before
an agent is connected, and when a call ends.

To build your own call dashboard, fetch the call records and calculate the numbers
yourself. [Building Your Dashboard](/guide/build-your-dashboard) explains how, and
[Dashboard Metrics](/reference/dashboard-metrics) shows how each number is calculated.

To let an agent's calls ring in your own app, follow
[Answer Calls in Your App](/guide/answer-calls-in-your-app).

## Core concepts

| Term | What it means |
| --- | --- |
| Company | Your organisation on the platform. Your API key belongs to one company, so every request reaches only that company's data and you never send a company ID. |
| Service | A calling service under your company, identified by a dotted `serviceId` such as `10042.1.1999.2000`. Outbound calls and audio prompts are billed against a service. |
| Content | An audio prompt, identified by a numeric `contentId`. Upload it once and use the ID in any number of calls. |
| Transaction ID | Your own ID for each request, sent in the `X-Transaction-Id` header. We send it back in the response, and in every webhook about the call you scheduled. See [Transaction IDs](/guide/authentication#transaction-ids). |
| Call flow | The IVR routing a call goes through, identified by `callFlowId`. |

## Conventions

Every endpoint works the same way, so once you have called one you know how to call the rest.

| | Rule |
| --- | --- |
| Reading (`GET`) | Filters go in query parameters, for example `?from=2026-12-01&to=2026-12-21`. There is never a body. |
| Creating or changing (`POST`, `PUT`, `DELETE`) | Send a JSON body with `Content-Type: application/json`. |
| Uploading a file | The only exception: `multipart/form-data`, with the file in a part named `file` and the other values as JSON in a part named `meta`. |
| Names | Fields are camelCase, such as `customerNumber` and `callFlowId`. |
| Times | ISO 8601 with the offset, such as `2026-12-21T19:22:37+05:30`. Dates alone are `yyyy-MM-dd`. In a URL, write the `+` as `%2B`. |
| Phone numbers | Strings in local format, such as `"0771234567"`. |
| Responses | JSON. A list comes as `{ "items": [...], "nextCursor": "...", "hasMore": true }`; pass `cursor` to get the next page. [Call Records](/api/call-records) names its list `records`, and the [IVR Call Summary](/api/ivr-call-summary) uses page numbers. Only CSV, audio and ZIP downloads are not JSON. |
| Outcome | The HTTP status: `200` read, `201` created, `202` accepted and still running, `204` deleted. Any other status is an error. |
| Errors | Always `{ "code", "message", "transactionId" }`, plus `fields` when some of your fields are wrong. [Error Codes](/reference/errors) has the full list. |

## Next

Start with the [Quickstart](/guide/quickstart) to place your first call, or read
[Authentication](/guide/authentication) for how credentials are issued.
