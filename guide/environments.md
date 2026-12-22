# Base URL

Every endpoint is served from one base URL:

```
https://pabx.dwesk.cloud/gateway/v1
```

A full URL is the base plus the endpoint path:

```
https://pabx.dwesk.cloud/gateway/v1 + /call-records
= https://pabx.dwesk.cloud/gateway/v1/call-records
```

Keep the base URL in configuration rather than in code:

```bash
DWESK_API_BASE=https://pabx.dwesk.cloud/gateway/v1
DWESK_API_KEY=dxk_...
```

```ts
export const config = {
  apiBase: process.env.DWESK_API_BASE!,
  apiKey: process.env.DWESK_API_KEY!,
};
```

## Endpoints

| Endpoint | What it does |
| --- | --- |
| `POST /outbound-calls` | Schedule an outbound campaign, survey or task call |
| `GET /outbound-calls` | Results of your outbound calls |
| `POST /queue-uploads` | Upload a CSV of numbers into a dialler queue |
| `POST /contents` | Upload an audio prompt |
| `POST /direct-mappings` | Route a customer's calls to one agent |
| `DELETE /direct-mappings/{mappingId}` | Cancel a direct mapping |
| `POST /recording-exports` | Export call recordings for a date range |
| `GET /customer-calls` | Find calls by customer number |
| `GET /customer-calls/{callId}/recording` | Download one call's recording |
| `GET /call-records` | The calls behind the PBX dashboard |
| `GET /call-records/counts` | Totals to check your stored data |
| `GET /ivr/call-summary` | Calls through an IVR flow |
| `GET /ivr/recordings/{kind}/{id}` | One IVR call recording |
| `GET /ivr/reports` | IVR flow and agent reports as CSV |

Every endpoint takes the same [authentication](/guide/authentication) headers and returns
errors in the same shape. See [Error Codes](/reference/errors).

::: info Older integrations
Integrations built before this API call the middleware and web hosts with Basic
authentication. Those addresses keep working for the systems that already use them. New
integrations use only the base URL on this page.
:::
