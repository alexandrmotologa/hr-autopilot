# API Endpoints

All AI routes run against server-configured provider keys (with optional request-header overrides) and fall back cleanly to the deterministic parser when rate limits are reached or no key is configured.

## `GET /api/health`

Returns service status, configured server-side LLM providers, Supabase readiness, and webhook status.

## `GET /api/workspace` & `POST /api/workspace`

Loads and persists stateful HR workspace mutations (onboarding approvals, leave decisions, offboarding finalizations, employee edits, policy updates, and demo resets) in Supabase Postgres, backed by per-IP rate limiting for new workspace creation.

## `POST /api/ai/parse-candidate`

Accepts `{ "rawText": string }` (`5..20,000` characters) and returns `{ "data": ParsedCandidate, "engine": "openai" | "anthropic" | "gemini" | "deterministic-fallback" }`.

## `POST /api/ai/parse-candidate-file`

Accepts multipart `FormData` with a `.pdf`, `.docx`, `.txt`, or `.md` file (max `4 MB`), extracts up to `20,000` characters using `unpdf` / `mammoth`, and returns `{ "fileName", "extractedText", "data", "engine" }`.

## `POST /api/ai/parse-leave`

Accepts `{ "rawText": string }` (`3..1,000` characters) and returns `{ "data": { "startDate", "endDate", "leaveType", "reason" }, "engine": ... }`.

## `POST /api/ai/draft-offboarding`

Accepts employee details, `lastWorkingDay`, `unusedLeaveDays`, `totalSettlementEur`, and handover `notes`. Returns bilingual handover summaries (`handoverChecklistSummaryEn`, `handoverChecklistSummaryRo`).

## `POST /api/ai/qa`

Accepts `{ "question": string (2..500 chars), "locale": "en" | "ro", "workspaceId"?, "state"? }`. Runs pre-LLM domain scope and prompt-injection checks (`evaluateHrQuestionScope`) and answers strictly from live workspace state.

## `POST /api/webhooks/dispatch`

Forwards an Outbox notification payload to a validated public HTTPS `webhookUrl` (or `HR_OUTBOX_WEBHOOK_URL`), rejecting loopback/private network targets (anti-SSRF). Returns `{ "delivered": boolean, "deliveryStatus": "delivered" | "logged_local" | "failed", "statusCode": number }`.
