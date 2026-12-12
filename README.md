<p align="center">
  <img src="docs/images/logo.png?raw=true" alt="HR Autopilot Logo" width="130" style="border-radius: 24px;" />
</p>

<h1 align="center">HR Autopilot</h1>

<p align="center">
  Human-in-the-loop HR operations cockpit for hiring &amp; onboarding, leave overlap analysis, and employee offboarding.
</p>

<p align="center">
  <a href="https://hr-autopilot-three.vercel.app">Live Demo</a> &bull;
  <a href="docs/ARCHITECTURE.md">Architecture</a> &bull;
  <a href="docs/API.md">API Reference</a> &bull;
  <a href="LICENSE">MIT License</a>
</p>

<p align="center">
  <img src="docs/images/hr-autopilot_demo.gif?raw=true" alt="HR Autopilot End-to-End Walkthrough" width="820" />
</p>

## Overview

HR Autopilot is built with Next.js App Router, TypeScript, Tailwind CSS, Zod, and Supabase Postgres. It automates routine HR administration when an HR specialist is on maternity leave, while keeping compensation, team coverage conflicts, and final exit approvals gated by human sign-off.

## Core Workflows

1. **Hiring and Onboarding (`/onboarding`)**
   Starts with a clean intake form and supports real CV uploads (PDF, DOCX, TXT, MD up to 4 MB and 20,000 characters), sample presets, or pasted recruiter notes. Extracts structured candidate fields, checks salary against department bands, lets HR choose the workstation kit, drafts an Offer Letter (A4 printable and downloadable as `.txt` / `.md`), and queues IT and Slack provisioning tasks. Manager approval adds the employee to the live roster with 90-day probation check-ins and logs notifications in the Outbox.

2. **Leave Requests and Team Overlap Engine (`/leave`)**
   Supports both Manager Console and Employee Self-Service modes, manual date picking, and slash commands (`/leave ...`, `/concediu ...`). Parses English and Romanian natural-language dates, calculates business days excluding weekends and Moldova public holidays, validates leave balance (suggesting a paid + unpaid split when exceeded), measures department coverage across overlapping leaves, and suggests conflict-free alternative windows. Approved requests generate valid RFC-5545 `.ics` calendar invites.

3. **Employee Offboarding and Liquidation (`/offboarding`)**
   Calculates pro-rata accrued leave for the active calendar year and unused leave compensation using the `monthlySalary / 21.75` daily rate plus final-month worked days, separates 18:00 automated SSO revocations from physical hardware return checks, drafts bilingual exit notices, and archives the employee upon sign-off.

4. **Command Center (`/`) and Directory (`/directory`)**
   Features clickable KPI cards with anchor navigation, dynamic maternity coverage tracking, 90-day probation check-ins, the Autopilot vs. Human Responsibility matrix, an audit trail, an integration Outbox (with SSRF-protected Webhook POST delivery), CSV export, and an HR Q&A assistant with strict domain scope and prompt-injection filtering.

## Screenshots

### Operations Command Center
![Operations Command Center](docs/images/dashboard-command-center.png?raw=true)

### Hiring and Onboarding Autopilot
![Hiring and Onboarding](docs/images/onboarding-workflow.png?raw=true)

### Leave Requests and Overlap Detection
![Leave Overlap Engine](docs/images/leave-overlap-engine.png?raw=true)

### Offboarding and Liquidation Calculator
![Offboarding Liquidation](docs/images/offboarding-liquidation.png?raw=true)

### Responsive Mobile View (RO)
<p align="center">
  <img src="docs/images/mobile-responsive-ro.png?raw=true" alt="Mobile Responsive Romanian UI" width="320" />
</p>

## Dual AI Execution and Guardrails

- **Live LLM Mode:** Runs on server-configured credentials (Google Gemini, OpenAI, or Anthropic) with per-IP burst rate limiting and daily safety caps enforced on the backend (`src/lib/ai/rate-limit.ts`).
- **Deterministic Fallback Mode:** When no server key is configured or a quota/limit is reached, built-in NLP and rule parsers extract candidate profiles, English/Romanian leave windows, and offboarding summaries without external calls.
- **HR Scope Guard:** Requests to `/api/ai/qa` are capped at 500 characters and checked pre-LLM (`evaluateHrQuestionScope`) to block off-topic coding, trivia, and prompt-injection queries before reaching the model.

## Persistence and Bilingual UI (EN / RO)

- **Supabase Cloud + Local Fallback:** Shared workspace state persists in Supabase Postgres (`src/lib/storage/supabase-server.ts`, schema in `docs/supabase_schema.sql`), with automatic fallback to browser `localStorage` when Supabase is unconfigured.
- **Instant `[ EN | RO ]` Switch:** Translates navigation labels, workflow badges, sample presets, offer letters, liquidation notices, Q&A answers, and audit logs between English and Romanian.

## Local Development

```bash
npm install
cp .env.example .env.local
npm run dev
```

Run tests and production checks:

```bash
npm test
npm run typecheck
npm run lint
npm run build
```

## Documentation

- [Architecture and Data Model](docs/ARCHITECTURE.md)
- [API Endpoints](docs/API.md)
- [Execution Blueprint](MASTER_PLAN.md)

## License

MIT. See [LICENSE](LICENSE).
