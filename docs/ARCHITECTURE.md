# Architecture Overview

## Layered Structure

- `src/lib/storage/types.ts`: Zod schemas and TypeScript contracts for employees, leave requests, liquidation records, audit events, outbox messages, and company policy.
- `src/lib/storage/local-store.ts`: `LocalDemoStore` implementing `HrDataStore` backed by versioned `localStorage` (`hr_autopilot_state_v1`), plus pure state transition helpers.
- `src/lib/storage/postgres-adapter.ts`: `PostgresStore` implementation stub of `HrDataStore` for swapping local demo persistence to Postgres or Supabase without modifying UI or domain logic.
- `src/lib/domain/`: Pure TypeScript business rules (`calendar.ts`, `leave-engine.ts`, `liquidation.ts`, `workflows.ts`, `qa-assistant.ts`) with full Vitest coverage.
- `src/lib/ai/`: Multi-provider LLM adapter (`client.ts`) with Zod response validation and deterministic English/Romanian fallback parsers (`fallback.ts`).
- `src/lib/i18n/`: Complete English (`en.ts`) and Romanian (`ro.ts`) dictionaries enforced by the shared `Dictionary` TypeScript interface.

## Persistence Strategy

API endpoints under `src/app/api/` are stateless compute handlers, making deployment on Vercel Serverless safe at any concurrency. Client state persists in browser `localStorage` and can be restored to the 12-employee `NordicSoft Operations` baseline via the `Reset Demo Data` button in the header.
