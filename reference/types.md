# Types

Copy the ones you need into your project. They match the requests, responses and webhooks on this
site.

## Lists and errors

```ts
export interface Page<T> {
  items: T[];
  nextCursor: string | null;
  hasMore: boolean;
}

export interface GatewayError {
  code: string;
  message: string;
  transactionId: string | null;
  fields?: Record<string, string>;
}
```

## Outbound calls

```ts
export interface CampaignCallRequest {
  type: "CAMPAIGN";
  toNumber: string;
  startTime: string;
  serviceId: string;
  contentId: number;
}

export type SurveyKey = "1" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9";

export interface SurveyCallRequest {
  type: "SURVEY";
  toNumber: string;
  startTime: string;
  serviceId: string;
  contents: {
    initial: number;
    invalid: number;
    noInput: number;
    keys: Partial<Record<SurveyKey, number>>;
  };
}

export type OutboundCallRequest = CampaignCallRequest | SurveyCallRequest;

export interface ScheduledCall {
  callId: number;
  campaignId: number;
  type: "CAMPAIGN" | "SURVEY";
  toNumber: string;
  startTime: string;
}

export type OutboundCallStatus =
  | "QUEUED"
  | "IN_PROGRESS"
  | "ANSWERED"
  | "NOT_ANSWERED"
  | "STOPPED";

export interface OutboundCall {
  callId: number;
  transactionId: string;
  campaignId: number | null;
  type: "CAMPAIGN" | "SURVEY";
  toNumber: string;
  status: OutboundCallStatus;
  reason: string | null;
  pressedKeys: string[];
  scheduledTime: string;
  answeredTime: string | null;
  endTime: string | null;
}

export type OutboundCallPage = Page<OutboundCall>;
```

## Uploads

```ts
export interface QueueUploadMeta {
  queueId: number;
  startTime: string;
}

export interface QueueUpload {
  queueId: number;
  startTime: string;
  leads: number;
  numbers: number;
}

export interface ContentMeta {
  serviceId: string;
  agentId: number;
}

export interface Content {
  contentId: number;
  serviceId: string;
  agentId: number;
}
```

## Direct mappings

```ts
export interface DirectMappingRequest {
  agentNumber: string;
  customerNumber: string;
  hotlineNumber: string;
  validFrom?: string;
  validUntil?: string;
}

export interface DirectMapping {
  id: number;
  agentNumber: string;
  customerNumber: string;
  hotlineNumber: string;
  validFrom: string;
  validUntil: string;
}
```

## Recording exports

```ts
export interface RecordingExportRequest {
  type: "CONNECT_AGENT" | "OUT_DIAL" | "IVR_VOICEMAIL" | "QUEUE_VOICEMAIL";
  flowId: number;
  from: string;
  to: string;
}

export interface RecordingExport {
  url: string;
  expiresAt: string;
  calls: number;
  recordings: number;
}
```

## Customer calls

```ts
export type EndReason =
  | "CUSTOMER_HUNG_UP"
  | "MISSED"
  | "BUSY"
  | "REJECTED"
  | "CANCELLED"
  | "UNREACHABLE"
  | "NO_ANSWER";

export interface CallLeg {
  liveCallId: number;
  agentId: number | null;
  agentNumber: string | null;
  status: string | null;
}

export interface CustomerCall {
  callId: number;
  direction: "INBOUND" | "OUTBOUND";
  customerNumber: string;
  flowId: number | null;
  status: "IN_PROGRESS" | "ANSWERED" | "NOT_ANSWERED";
  endReason: EndReason | null;
  startTime: string | null;
  answerTime: string | null;
  endTime: string | null;
  recording: "READY" | "PENDING" | "NONE";
  legs: CallLeg[];
}

export type CustomerCallPage = Page<CustomerCall>;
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

## Phone login

```ts
interface PhoneLogin {
  agentId: number;
  displayName: string;
  extension: string;
  webSocketUrl: string;
  domain: string;
  username: string;
  password: string;
  iceServers: IceServer[];
}

interface IceServer {
  urls: string[];
  username?: string;
  credential?: string;
}
```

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

The API uses ISO 8601 with the offset, such as `2026-12-28T11:00:00+05:30`, which `new Date()` reads
correctly. The [Incoming Call](/webhooks/incoming-call) webhook does too.

The other webhooks send `yyyy-MM-dd HH:mm:ss` in Sri Lanka time with no offset. Add the offset
yourself, so the result doesn't depend on where your server runs:

```ts
export function parseWebhookTime(value: string): Date {
  return new Date(value.replace(" ", "T") + "+05:30");
}
```
