# API Endpoints

All AI routes accept optional BYOK headers (`x-hr-ai-provider`, `x-hr-ai-key`, `x-hr-ai-model`) and fall back to server environment variables or the deterministic parser if no key is provided.

## `GET /api/health`

Returns service status, configured server-side LLM providers, fallback readiness, and webhook status.

## `POST /api/ai/parse-candidate`

Request body:

```json
{
  "rawText": "Candidate: Andrei Munteanu ..."
}
```

Returns `{ "data": ParsedCandidate, "engine": "openai" | "anthropic" | "gemini" | "deterministic-fallback" }`.

## `POST /api/ai/parse-leave`

Request body:

```json
{
  "rawText": "Need annual leave Aug 10 - Aug 14 for family trip"
}
```

Returns `{ "data": { "startDate", "endDate", "leaveType", "reason" }, "engine": ... }`.

## `POST /api/ai/draft-offboarding`

Request body includes employee name, role, department, reason, `lastWorkingDay`, `unusedLeaveDays`, `totalSettlementEur`, and handover `notes`. Returns bilingual handover summaries (`handoverChecklistSummaryEn`, `handoverChecklistSummaryRo`).

## `POST /api/webhooks/dispatch`

Forwards an Outbox notification payload to an optional `webhookUrl` (or `HR_OUTBOX_WEBHOOK_URL` from `.env`) and returns `{ "delivered": boolean, "deliveryStatus": "delivered" | "logged_local" | "failed", "statusCode": number }`.
