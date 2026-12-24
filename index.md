---
layout: home

hero:
  name: Dwesk PABX
  text: API Documentation
  tagline: Schedule campaign and survey calls, upload call queues and audio prompts, receive webhooks as calls happen, and get your call data, recordings and IVR reports.
  actions:
    - theme: brand
      text: Quickstart
      link: /guide/quickstart
    - theme: alt
      text: API Reference
      link: /api/outbound-call
    - theme: alt
      text: Answer Calls in Your App
      link: /guide/answer-calls-in-your-app

features:
  - title: Outbound Calling
    details: Schedule a campaign or survey call to any number with your own audio prompts, and read how each call went and which keys were pressed.
    link: /api/outbound-call
  - title: Answer Calls in Your App
    details: Have an agent's calls ring in your own app instead of Dwesk. The guide explains how it works and has a full example.
    link: /guide/answer-calls-in-your-app
  - title: Queue Upload
    details: Upload a CSV of lead IDs and customer numbers. The dialler calls them from the start time you choose and connects them to your agents.
    link: /api/queue-upload
  - title: Content Upload
    details: Upload a WAV prompt once, get a contentId back, and use it in any number of calls.
    link: /api/content-upload
  - title: Webhooks
    details: Push events for incoming calls, pre-connect notifications and call completion with a recording URL, plus a call records feed every 5 minutes.
    link: /webhooks/
  - title: Direct Agent Mapping
    details: Connect a customer to one agent, so their calls skip the menu and the queue and ring that agent.
    link: /api/direct-mapping
  - title: Recording Export
    details: Get a download link for a ZIP with the call recordings of up to 31 days.
    link: /api/recordings
  - title: Your Own Dashboard
    details: Show the Dwesk PBX dashboard numbers in your own system. Get every call once, then the changes every 5 minutes, and count them with our rules.
    link: /guide/build-your-dashboard
  - title: IVR Call Summary
    details: List the calls through an IVR flow by type and date range, the same data as the portal's IVR Call Summary, with a recording link for each answered call.
    link: /api/ivr-call-summary
  - title: IVR Reports
    details: Get IVR flow reports, missed calls and agent call reports as a CSV file straight away, with the same filters as the portal.
    link: /api/ivr-reports
  - title: Customer Calls
    details: Find every call with one customer, in and out, with the agents who were rung and the recording.
    link: /api/customer-calls
---
