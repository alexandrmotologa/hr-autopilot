# HR Autopilot

Human-in-the-loop HR operations cockpit built with Next.js App Router, TypeScript, Tailwind CSS, and Zod. Designed to automate repetitive HR administration while keeping final compensation, leave conflict, and employee exit approvals under manager control.

## Core Workflows

1. **Hiring and Onboarding (`/onboarding`)**
   Parses raw candidate notes or CV text into structured fields, validates salary against department bands, drafts an Offer Letter (A4 printable and downloadable as `.txt` / `.md`), and queues IT and Slack provisioning tasks. Manager approval adds the employee to the live roster with 90-day probation milestones and logs Slack and email notifications in the Outbox.

2. **Leave Requests and Team Overlap Engine (`/leave`)**
   Supports both Manager Console and Employee Self-Service modes, including slash commands (`/leave ...`, `/concediu ...`). Parses English and Romanian natural-language dates, calculates business days excluding weekends and Moldova public holidays, checks remaining balance, measures department coverage across overlapping leaves, and suggests conflict-free alternative windows. Approved requests generate valid `.ics` calendar invites.

3. **Employee Offboarding and Liquidation (`/offboarding`)**
   Calculates pro-rata accrued leave and unused leave compensation using the `monthlySalary / 21.75` daily rate plus final-month worked days, separates 18:00 automated SSO revocations from physical hardware return checks, drafts bilingual exit notices, and archives the employee upon sign-off.

4. **Command Center (`/`) and Directory (`/directory`)**
   Displays live headcount, maternity coverage status, pending approvals, 90-day probation check-ins, the Autopilot vs. Human Responsibility matrix, an audit trail, an integration Outbox (with optional real Webhook POST delivery), and a zero-hallucination HR Q&A drawer grounded in live state.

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
