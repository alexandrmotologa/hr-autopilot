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

HR Autopilot is built with Next.js App Router, TypeScript, Tailwind CSS, and Zod. It automates routine HR administration when an HR specialist is on leave, while keeping compensation, team coverage conflicts, and final exit approvals gated by human sign-off.

## Core Workflows

1. **Hiring and Onboarding (`/onboarding`)**
   Parses raw candidate notes or CV text into structured fields, validates salary against department bands, drafts an Offer Letter (A4 printable and downloadable as `.txt` / `.md`), and queues IT and Slack provisioning tasks. Manager approval adds the employee to the live roster with 90-day probation milestones and logs Slack and email notifications in the Outbox.

2. **Leave Requests and Team Overlap Engine (`/leave`)**
   Supports both Manager Console and Employee Self-Service modes, including slash commands (`/leave ...`, `/concediu ...`). Parses English and Romanian natural-language dates, calculates business days excluding weekends and Moldova public holidays, checks remaining balance, measures department coverage across overlapping leaves, and suggests conflict-free alternative windows. Approved requests generate valid `.ics` calendar invites.

3. **Employee Offboarding and Liquidation (`/offboarding`)**
   Calculates pro-rata accrued leave and unused leave compensation using the `monthlySalary / 21.75` daily rate plus final-month worked days, separates 18:00 automated SSO revocations from physical hardware return checks, drafts bilingual exit notices, and archives the employee upon sign-off.

4. **Command Center (`/`) and Directory (`/directory`)**
   Displays live headcount, maternity coverage status, pending approvals, 90-day probation check-ins, the Autopilot vs. Human Responsibility matrix, an audit trail, an integration Outbox (with optional real Webhook POST delivery), and a zero-hallucination HR Q&A drawer grounded in live state.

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

## Dual AI Execution Engine

- **Live LLM Mode (Optional):** Works with OpenAI (`gpt-4o-mini`), Anthropic Claude (`claude-3-5-haiku-latest`), or Google Gemini (`gemini-2.0-flash`) configured via environment variables or the in-app Settings modal (BYOK stored in browser `localStorage` only).
- **Deterministic Fallback Mode:** When no API key is configured, built-in NLP and rule parsers extract candidate profiles, English/Romanian leave windows, and offboarding summaries without external network calls.

## Instant Bilingual UI (EN / RO)

The header includes an `[ EN | RO ]` switch that translates all navigation labels, domain badges, presets, generated offer letters, exit notices, Q&A responses, and audit logs between English and Romanian.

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
