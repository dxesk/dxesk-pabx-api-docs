# Types

Copy these into your project. They mirror the payloads documented across this site, with
optionality matching what the platform actually sends.

## Requests

```ts
export interface CampaignCallRequest {
  toNumber: string;
  startTime: string;
  transactionId: string;
  companyId: string;
  serviceId: string;
  type: "CAMPAIGN";
  contentId: string;
}

export interface SurveyCallRequest {
  toNumber: string;
  startTime: string;
  transactionId: string;
  companyId: string;
  serviceId: string;
  type: "SURVEY";
  dtmfOptions: string;
  contentMapping: string;
}

export interface TaskCallRequest {
  toNumber: string;
  startTime: string;
  transactionId: string;
  companyId: string;
  serviceId: string;
  type: "TASK_CALL";
}

export type OutboundCallRequest =
  | CampaignCallRequest
  | SurveyCallRequest
  | TaskCallRequest;

export interface QueueUploadRequest {
  File: Blob;
  startTime: string;
  companyId: string;
  queueId: string;
  transactionId: string;
}

export type ApiType = "CAMPAIGN" | "SURVEY" | "TASK_CALL";

export interface ContentUploadRequest {
  attachment: Blob;
  serviceId: string;
  agentId?: number;
  description?: string;
}

export interface CreateMappingRequest {
  companyId: number;
  agentNumber: string;
  customerNumber: string;
  hotlineNumber: string;
  validFrom?: string;
  validUntil?: string;
}
```

## Responses

```ts
export interface MiddlewareResponse {
  status: string;
  message: string;
  transactionId?: string;
}

export interface QueueUploadResponse extends MiddlewareResponse {
  leadId?: string;
}

export interface ContentUploadResponse {
  status: number;
  msg: string;
  contentId: number;
  service: string | null;
}

export interface MappingResponse {
  status: number;
  message: string;
  transactionId?: string;
  numberToDial?: string;
  role?: string;
}

export type RecordingType =
  | "IVR_VOICEMAIL_ALL"
  | "QUEUE_VOICEMAIL_ALL"
  | "OUT_DIAL_CALLS"
  | "CONNECT_AGENT";

export interface RecordingExportResponse {
  status: string;
  statusCode: string;
  companyId?: number;
  cdr?: unknown[];
  txId?: string;
  readyTime?: string;
  url?: string;
}
```

## Call records

```ts
export type CallType = "INCOMING" | "CONNECT_DIAL" | "QUEUE_DIAL" | "OUTGOING";

export type CallStatus =
  | "WAITING"
  | "RINGING"
  | "ANSWERED"
  | "TRANSFER"
  | "CONFERENCE"
  | "VOICEMAIL"
  | "FAILED";

export interface CallRecord {
  id: number;
  channelId: string;
  companyId: number;
  callerNumber: string | null;
  agentCli: number | null;
  callType: CallType;
  callStatus: CallStatus | null;
  callStartTime: string | null;
  agentRingStartTime: string | null;
  agentConnectTime: string | null;
  callEndTime: string | null;
  connected: boolean | null;
  callFlowId: number | null;
  updatedAt: string;
}

export interface CallRecordsPage {
  records: CallRecord[];
  nextCursor: string;
  hasMore: boolean;
  nextPollAfter: string | null;
}

export interface CallRecordCountsDay {
  date: string;
  total: number;
  byStatus: Partial<Record<CallStatus, number>>;
  byType: Partial<Record<CallType, number>>;
}

export interface CallRecordCountsResponse {
  days: CallRecordCountsDay[];
}

export interface CallRecordsFeedBatch {
  companyId: number;
  from: string;
  to: string;
  records: CallRecord[];
  complete: boolean;
  cursor: string;
}

export interface GatewayError {
  code: string;
  message: string;
  transactionId: string | null;
}
```

## IVR call summary

```ts
export type IvrSummaryType =
  | "ALL_DIAL_CALLS"
  | "OUT_DIAL_CALLS"
  | "DIRECT_CALL_MAPPING"
  | "CONNECT_AGENT_CALLS"
  | "TRANSFER_CALLS"
  | "CONFERENCE_CALLS"
  | "IVR_UPLOAD_CALLS";

export interface IvrDialCall {
  id: number;
  dialType: string;
  callerNumber: string;
  hotlineNumber: string | null;
  agentCli: string | null;
  status: string;
  finished: boolean;
  dialStartTime: string;
  dialEndTime: string | null;
  callStartTime: string | null;
  callEndTime: string | null;
  ringCount: number | null;
  agentsNotAnswered: string[];
  voicemailAvailable: boolean;
  transferAvailable: boolean;
  conferenceAvailable: boolean;
  details: string;
}

export interface IvrOutDialCall {
  id: number;
  fromNumber: string;
  toNumber: string;
  status: string;
  startTime: string;
  endTime: string | null;
  details: string;
  recordingUrl: string | null;
}

export interface IvrAgentCall {
  id: number;
  hotlineNumber: string | null;
  agentCli: string | null;
  customerNumber: string;
  status: string;
  startTime: string;
  endTime: string | null;
  details: string;
  recordingUrl: string | null;
}

export interface IvrUploadCall {
  campaignId: string;
  callId: number;
  fromNumber: string;
  toNumber: string;
  scheduledTime: string | null;
  executedTime: string | null;
  startTime: string | null;
  endTime: string | null;
  result: string | null;
}

export interface IvrCallSummaryPage {
  flowId: number;
  type: IvrSummaryType;
  from: string;
  to: string;
  page: number;
  size: number;
  totalItems: number;
  totalPages: number;
  items: Array<IvrDialCall | IvrOutDialCall | IvrAgentCall | IvrUploadCall>;
}
```

`items` holds one shape per `type`. See
[Summary types](/api/ivr-call-summary#summary-types) for which.

[IVR Reports](/api/ivr-reports) return CSV, so they have no types here.

## Webhooks

```ts
export interface IncomingCallWebhook {
  customerCli: string;
  dateTime: string;
  callId: string;
  companyId: string;
  callFlowId: string;
}

export interface PreConnectWebhook {
  customerCli: string;
  status: "ANSWERED";
  answeredTime: string;
  queueId: number;
  transactionId: string;
}

export type CauseCode = "001" | "002" | "003" | "004" | "005";

export interface QueueCallEndWebhook {
  customerCli: string;
  agentCli: string | null;
  status: "SUCCESS" | "FAILED";
  cause?: CauseCode;
  endTime: string;
  queueId: number;
  totalTime: number;
  transactionId: string;
}

export interface SurveyInteraction {
  step: number;
  input: string;
}

export interface OutboundCallEndWebhook {
  customerCli: string;
  callStatus: "SUCCESS" | "FAILED";
  answeredTime?: string;
  endTime: string;
  transactionId: string;
  surveySummary?: string;
  surveyInteractions?: SurveyInteraction[];
}

export interface ConnectAgentCallEndWebhook {
  callId: string;
  companyId: string;
  customerCli: string;
  callType: "CONNECT_DIAL";
  status: "ANSWERED" | "FAILED";
  callFlowId: string;
  agentCli: string;
  callStartTime?: string;
  callEndTime?: string;
  recordingUrl?: string;
}

export type DweskWebhook =
  | IncomingCallWebhook
  | PreConnectWebhook
  | QueueCallEndWebhook
  | OutboundCallEndWebhook
  | ConnectAgentCallEndWebhook;
```

## Parsing timestamps

Two formats are in play. Incoming-call events and the call records endpoints use ISO-8601
with an offset, such as `2026-10-08T09:00:59+05:30`, which `new Date()` parses correctly.
Everything else uses `yyyy-MM-dd HH:mm:ss` in server local time, which `new Date()` will not
parse reliably across runtimes:

```ts
export function parsePlatformTime(value: string): Date {
  return new Date(value.replace(" ", "T"));
}
```

That yields a Date interpreted in the *runtime's* local zone. If your server does not run
in the platform's timezone, apply the offset explicitly rather than trusting the default.
