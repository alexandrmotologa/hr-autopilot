# Architecture Overview

## Layered Structure

- `src/lib/storage/types.ts`: Zod schemas and TypeScript contracts for employees, leave requests, liquidation records, audit events, outbox messages, and company policy.
- `src/lib/storage/supabase-server.ts` & `docs/supabase_schema.sql`: Supabase Postgres persistence layer for multi-workspace state and AI rate-limit counters.
- `src/lib/storage/local-store.ts`: `LocalDemoStore` implementing `HrDataStore` backed by browser `localStorage` (`hr_autopilot_state_v1`) as an offline/sandbox fallback, plus pure state transition helpers.
- `src/lib/storage/postgres-adapter.ts`: `PostgresStore` adapter implementing `HrDataStore`.
- `src/lib/domain/`: Pure TypeScript business rules (`calendar.ts`, `leave-engine.ts`, `liquidation.ts`, `workflows.ts`, `qa-assistant.ts`) covered by Vitest unit tests.
- `src/lib/ai/`: Multi-provider LLM adapter (`client.ts`), deterministic English/Romanian parsers (`fallback.ts`), and rate-limit enforcement (`rate-limit.ts`).
- `src/lib/i18n/`: Complete English (`en.ts`) and Romanian (`ro.ts`) dictionaries enforced by the shared `Dictionary` interface, plus label humanizers (`labels.ts`).
- `src/lib/utils/security.ts`: Client IP hashing, public HTTPS webhook validation (anti-SSRF), and rate-limit helpers.

## Persistence Strategy

API endpoints under `src/app/api/` run as stateless Next.js Route Handlers on Vercel. Workspace mutations sync with Supabase Postgres via `/api/workspace`, while the `Reset Demo` action in the header restores the 12-employee `NordicSoft Operations` baseline.
