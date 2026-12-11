# HR Autopilot: Comprehensive Architecture, UX/UI & Execution Blueprint

> **Project Directory:** `B:\workgit\hr-autopilot`
> **Target Deployment:** Vercel (Production URL + Interactive Public Sandbox)
> **Language Support:** English (default codebase & UI) + Instant **EN / RO** UI toggle (required for Romanian video demonstration)
> **Core Thesis:** Replace ~80% of repetitive HR administration when an HR specialist goes on maternity leave, while keeping strict **Human-in-the-Loop (HITL)** approval gates for final legal, financial, and team decisions.

---

## 1. Product Vision & Evaluation Criteria

This application solves a concrete business problem: **an HR specialist is going on maternity leave, and the company wants to automate her core workflows without hiring a replacement.**

The three mandatory workflows must work end-to-end with realistic preloaded company data, zero broken states, and clear separation between **Automated System/AI Actions** and **Human Decisions**:

1. **Hiring & Onboarding:** Candidate intake (raw CV/text or preset) -> structured AI extraction -> automated offer/contract draft & IT provisioning checklist -> 1-click Human Approval -> live employee creation.
2. **Leave Requests & Calendar Coordination:** Natural-language leave request -> automated balance check, business-day calculation & team overlap analysis -> conflict warning or auto-approval recommendation -> 1-click Manager Approval -> live balance & calendar update.
3. **Employee Offboarding & Exit:** Employee departure trigger -> automated unused-leave payout calculation, IT access revocation checklist & termination summary draft -> Human hardware/sign-off confirmation -> employee archived & audit trail recorded.

### Key Differentiators That Win the Offer
- **Explicit "Autopilot vs. Human" Transparency:** Every screen and every workflow step visibly tags what was **Automated (AI / Rules)** vs. what requires **Human Approval (HITL)**, plus calculates exact HR minutes saved.
- **Zero-Failure Dual AI Engine:** Works with real LLM APIs (**OpenAI, Anthropic Claude, Google Gemini** via `.env` or in-app BYOK Settings modal) AND automatically falls back to a deterministic smart parser/generator when no API key is configured, ensuring 100% reliability for evaluators and video recording.
- **Instant EN / RO Toggle:** Every UI label, status badge, sample candidate, leave preset, generated contract/notice, and audit log entry switches cleanly between English and Romanian in one click.
- **Simulated Integration Outbox:** Shows realistic Slack Block Kit messages, Welcome/Offer emails, and IT Webhook JSON payloads triggered automatically on human approval.

---

## 2. Technical Architecture & Scalability

### 2.1 Recommended Stack
- **Framework:** Next.js 15+ (App Router, TypeScript strict mode)
- **Styling:** Tailwind CSS v3.4+ + `lucide-react` icons + clean CSS design tokens
- **Validation & Schemas:** `zod` for all AI extraction payloads, API route requests, and workflow state transitions
- **Testing:** `vitest` (unit + domain engine tests for leave math, overlap detection, liquidation payout, AI parser fallback) + Playwright/Puppeteer visual & reflow check
- **Deployment:** Vercel (`vercel.json` or clean zero-config Next.js deployment; NO native binary dependencies like `better-sqlite3` that fail on Vercel Serverless!)

### 2.2 Persistence & Scalability Strategy (Vercel-Safe!)
Vercel Serverless functions have an ephemeral filesystem, so local SQLite files do not persist across requests in production. Solve this cleanly via a **Repository Pattern (`src/lib/storage/`)**:

1. **Client-Persistent + API-Stateless Demo Mode (Default on Vercel):**
   - Canonical realistic company dataset lives in `src/data/seed.ts` (12 employees, 3 departments, pre-existing leave requests, 3 pipeline candidates, hardware inventory, audit log).
   - Server API routes (`/api/ai/parse-candidate`, `/api/ai/parse-leave`, `/api/ai/generate-offboarding`) are pure stateless compute endpoints (safe at unlimited serverless concurrency).
   - Stateful mutations (`approveCandidate`, `submitLeaveRequest`, `decideLeaveRequest`, `completeOffboarding`) run through a deterministic domain engine (`src/lib/domain/`) persisted cleanly in `localStorage` (versioned schema key `hr_autopilot_state_v1`), with a 1-click **"Reset Demo Data"** button in the header.
2. **Production Database Adapter Ready (`Postgres / Supabase`):**
   - Define `interface HrDataStore` (`getEmployees`, `createEmployee`, `listLeaveRequests`, `updateLeaveDecision`, `createOffboardingRecord`, `appendAuditEvent`) so swapping `LocalDemoStore` for `PostgresStore` (Supabase/Neon) requires changing only one provider without touching UI or domain logic.

### 2.3 Folder Structure
```text
hr-autopilot/
├── MASTER_PLAN.md
├── package.json
├── tsconfig.json
├── next.config.ts
├── vitest.config.ts
├── src/
│   ├── app/
│   │   ├── layout.tsx              # Inter + JetBrains Mono fonts, metadata, AppProvider
│   │   ├── globals.css             # Design tokens, tabular-nums, print styles for contracts
│   │   ├── page.tsx                # Command Center & Automation vs Human Matrix
│   │   ├── onboarding/page.tsx     # Hiring & Onboarding workflow
│   │   ├── leave/page.tsx          # Leave Requests, Conflict Analyzer & Team Calendar
│   │   ├── offboarding/page.tsx    # Offboarding, Liquidation Calculator & IT Revocation
│   │   ├── directory/page.tsx      # Employee Directory & Policy Rules
│   │   └── api/
│   │       ├── health/route.ts
│   │       ├── ai/parse-candidate/route.ts
│   │       ├── ai/parse-leave/route.ts
│   │       └── ai/draft-offboarding/route.ts
│   ├── components/
│   │   ├── layout/
│   │   │   ├── AppShell.tsx        # Top nav / sidebar, EN-RO switch, BYOK badge, Reset Demo
│   │   │   ├── DemoGuideDrawer.tsx # Collapsible 2-min walkthrough checklist for video
│   │   │   └── SettingsModal.tsx   # Optional BYOK LLM key + company leave policy config
│   │   ├── shared/
│   │   │   ├── HitlBadge.tsx       # Clear "AUTO (AI)" vs "HUMAN APPROVAL" pill badges
│   │   │   ├── AuditOutbox.tsx     # Live Slack/Email/Webhook payload previewer
│   │   │   └── PrintableDoc.tsx    # Clean offer letter / termination notice modal + print
│   │   ├── dashboard/
│   │   ├── onboarding/
│   │   ├── leave/
│   │   └── offboarding/
│   ├── lib/
│   │   ├── i18n/
│   │   │   ├── en.ts
│   │   │   ├── ro.ts
│   │   │   └── index.ts
│   │   ├── domain/
│   │   │   ├── calendar.ts         # Business days calculator (excludes weekends + MD holidays)
│   │   │   ├── leave-engine.ts     # Balance check, dept overlap %, coverage score, verdict
│   │   │   ├── liquidation.ts      # Pro-rata leave accrual & exit payout calculation
│   │   │   └── workflows.ts        # Onboarding & offboarding task template generators
│   │   ├── ai/
│   │   │   ├── client.ts           # Multi-provider adapter (OpenAI / Gemini / Anthropic) + Zod
│   │   │   └── fallback.ts         # Deterministic regex/NLP parser when no API key is set
│   │   ├── storage/
│   │   │   ├── types.ts            # Strict Zod schemas & TypeScript types
│   │   │   └── store.tsx           # React Context + localStorage persistence + seed reset
│   │   └── data/
│   │       └── seed.ts             # 12 realistic employees, 3 depts, calendar & candidates
└── tests/
    ├── leave-engine.test.ts
    ├── liquidation.test.ts
    ├── calendar.test.ts
    └── ai-fallback.test.ts
```

---

## 3. Realistic Preloaded Dataset (`src/lib/data/seed.ts`)

Use realistic local/European names, emails, salaries, start dates, and overlapping leave records so every edge case is immediately testable without typing from scratch:

- **Company Name:** `NordicSoft Operations` (Chisinau / EU Remote, 12 active employees, 21 annual leave days/year standard, Moldova Labor Code aligned daily divisor `21.75` working days/month).
- **Departments & Coverage:**
  1. **Engineering (5 employees):**
     - `Radu Cebotari` (Senior Backend Engineer, 3,200 EUR, started `2023-03-15`, 14 days remaining) — **Already has Approved Leave: Aug 10 - Aug 14** (creates an intentional overlap conflict for demo!).
     - `Elena Moraru` (Frontend Engineer, 2,600 EUR, started `2024-01-10`, 16 days remaining) — **Already has Approved Leave: Aug 11 - Aug 13** (2/5 engineers out -> triggers 60% coverage warning!).
     - `Vladislav Rusu` (QA Automation Engineer, 2,100 EUR, started `2024-06-01`, 18 days remaining) — ideal candidate for testing Leave Request #1 (conflict demo on Aug 10-14) or Leave Request #2 (clean auto-eligible dates in September).
     - `Dumitru Pascal` (DevOps Engineer, 2,900 EUR, started `2022-09-01`, 11 days remaining).
     - `Alina Lungu` (Tech Lead, 3,800 EUR, started `2021-05-12`, 9 days remaining) — designated department approver.
  2. **Sales & Growth (4 employees):**
     - `Cristina Bivol` (Account Executive, 1,900 EUR, started `2023-11-01`, 12 days remaining) — **Ideal candidate to demo Offboarding** (has MacBook Pro M3, Office Keycard #44, Google Workspace, HubSpot CRM, Slack; unused leave payout auto-calculated!).
     - `Mihai Cojocaru` (BDR, 1,400 EUR, started `2025-02-01`, 19 days remaining).
     - `Daria Popa` (Customer Success, 1,650 EUR, started `2024-04-15`, 15 days remaining).
     - `Igor Sava` (Head of Sales, 3,100 EUR, started `2022-02-01`, 8 days remaining).
  3. **Operations & Finance (3 employees):**
     - `Natalia Gherasim` (HR Specialist - On Maternity Leave, 1,800 EUR, status `on_maternity_leave`) — reinforces the exact test story!
     - `Sergiu Lungu` (Finance Controller, 2,400 EUR, started `2023-07-01`, 13 days remaining).
     - `Victoria Ursu` (Operations Coordinator, 1,700 EUR, started `2024-08-19`, 17 days remaining).

- **3 Pre-Built Candidate CV Presets (1-click paste in Onboarding):**
  1. `Andrei Munteanu` -> Full-Stack TypeScript Developer (2,800 EUR, Engineering, starts Sept 1).
  2. `Maria Cazacu` -> Performance Marketing Specialist (1,950 EUR, Sales & Growth, starts Aug 25).
  3. `Bogdan Vieru` -> Junior Support & QA Specialist (1,200 EUR, Operations, starts Sept 8).

- **Pre-Built Leave Requests & Audit History:**
  - 2 historical approved/rejected requests + 1 pending request ready in the queue (`Mihai Cojocaru` requesting Sept 14 - Sept 18 -> clean 100% Sales coverage, `AUTO_ELIGIBLE`!).

---

## 4. Detailed Feature Specifications (The 3 Core Flows + Dashboard)

### 4.1 Module 1: Operations Command Center (`/`)
- **Top Summary Cards (`tabular-nums`):**
  - Active Employees (`11 active + 1 on maternity leave`)
  - Pending Human Approvals (`count` with direct jump links)
  - Automated Tasks Executed (`count` + estimated HR hours saved this month, e.g. `14.5h saved`)
  - Today's Team Coverage (`%` across departments)
- **Autopilot vs. Human Responsibility Matrix:**
  A crisp 3-row architectural table explaining at a glance:
  | Process | What AI & Rules Do Automatically | What Only the Human Approves | Avg Time Saved |
  | :--- | :--- | :--- | :--- |
  | **Hiring & Onboarding** | Parses CV, validates budget band, drafts Offer Letter, creates IT & access provisioning tasks | Confirms final salary/start date & clicks **Approve Offer** | ~90 min / hire |
  | **Leave Management** | Parses natural-language request, counts business days, checks leave balance & team overlaps | Reviews conflict alert & clicks **Approve / Reject** | ~20 min / request |
  | **Offboarding** | Calculates pro-rata unused leave payout, builds IT revocation checklist, drafts termination notice | Confirms physical hardware return & clicks **Finalize Exit** | ~65 min / exit |
- **Live Outbox & Audit Log:** Shows real-time simulated Slack alerts, email notifications, and webhook payloads with timestamps and actor tags (`[AI AUTOPILOT]` vs `[HUMAN APPROVED]`).

### 4.2 Module 2: Hiring & Onboarding (`/onboarding`)
1. **Step 1 - Candidate Intake (Automated AI Parsing):**
   - Large textarea to paste raw CV text, LinkedIn summary, or recruiter note + 3 one-click **"Load Sample CV"** chips.
   - Optional role target selector or let AI infer everything.
   - Clicking **"Analyze & Draft Onboarding"** triggers `/api/ai/parse-candidate` (LLM structured output via Zod, or deterministic parser fallback if no API key).
2. **Step 2 - Editable Review & Automated Artifacts:**
   - **Extracted Candidate Profile:** Full Name, Email (auto-suggested `@nordicsoft.md`), Role, Department, Gross/Net Monthly Salary (EUR), Start Date, Contract Type (`Full-Time CIM` / `B2B`), Key Skills, plus **AI Fit & Policy Checks** (e.g., `"Salary within Engineering band (2,200 - 3,500 EUR)"`).
   - **Generated Tab 1: Offer Letter & Contract Preview:** Formal, ready-to-send offer document populated with all extracted fields + **Print / Export** button.
   - **Generated Tab 2: Automated IT & HR Provisioning Tasks:** Auto-generated tasks grouped by owner (`System Auto-Queued` vs `IT / Manager Confirm`):
     - Provision corporate email (`andrei.munteanu@nordicsoft.md`)
     - Invite to Slack channels (`#general`, `#engineering`, `#onboarding`)
     - Provision GitHub org & Jira seats
     - Assign workstation hardware (MacBook Pro + Access Badge)
     - Schedule Day-1 welcome message & 30-day check-in
3. **Step 3 - Human Gate (HITL):**
   - Manager can adjust Salary or Start Date inline if needed, then clicks **"Approve & Launch Onboarding"**.
   - **Immediate State Updates:**
     - New employee is added to `employees` list (`status: "onboarding"` or `"active"`).
     - Automated welcome email + Slack `#general` announcement appear in the Outbox.
     - Audit log records both `[AI AUTOPILOT] Extracted CV & drafted onboarding pack` and `[HUMAN APPROVED] Offer approved by Tech Lead`.

### 4.3 Module 3: Leave Requests & Overlap Engine (`/leave`)
1. **Natural-Language Request Box + Quick Presets:**
   - Select employee (or keep pre-selected `Vladislav Rusu`) + natural-language input:
     - Preset 1 (Conflict Demo): *"Need annual leave Aug 10 - Aug 14 for family trip"* (overlaps with Radu & Elena in Engineering!).
     - Preset 2 (Clean Auto-Eligible Demo): *"Taking 3 days off Sept 21 - Sept 23"* (no overlaps, full coverage!).
   - Clicking **"Check Eligibility & Overlaps"** calls `/api/ai/parse-leave` + runs deterministic `evaluateLeaveRequest()` engine.
2. **Automated Verification Card (No Manual Excel Needed!):**
   - **Parsed Dates & Business Days:** Exact start/end date, excludes Saturdays, Sundays, and Moldova public holidays (e.g., Aug 27 Independence Day, Aug 31 Limba Noastra) -> shows `5 working days`.
   - **Balance Check:** `18 days available - 5 requested = 13 days remaining` (Green badge).
   - **Team Overlap & Coverage Check:**
     - Scans all approved/pending leaves in the **same department** (`Engineering`, 5 members).
     - If `Radu` + `Elena` + `Vladislav` are out -> **3/5 out -> 40% coverage** -> **Amber/Red Warning Badge**: `"Coverage drops below 70% threshold. Suggest shifting to Aug 17 - Aug 21 (100% coverage)."`
   - **System Recommendation Pill:** `AUTO_ELIGIBLE (Low Risk)` vs `NEEDS_MANAGER_REVIEW (Team Conflict)`.
3. **Interactive Department Calendar View:**
   - Clean timeline / weekly strip showing August & September leaves per department so the manager visually sees the overlap immediately!
4. **Human Gate (HITL):**
   - Queue of pending requests showing the exact automated verdict.
   - Manager clicks **"Approve"** (or **"Reject & Send Suggested Dates"**).
   - Approving deducts days from employee balance, adds the block to the calendar, generates Slack `#team-updates` & Email confirmation in the Outbox, and logs to Audit Trail.

### 4.4 Module 4: Offboarding & Liquidation (`/offboarding`)
1. **Trigger Employee Departure:**
   - Select any active employee (default suggestion: `Cristina Bivol`, Sales) + Termination Reason (`Resignation`, `Mutual Agreement`, `Contract End`) + Last Working Day + Notes.
2. **Automated Liquidation & Revocation Engine:**
   - **Pro-Rata Unused Leave & Payout Calculator:**
     - Calculates accrued leave days for current year up to Last Working Day minus days used.
     - Computes daily rate (`monthlySalary / 21.75`) * unused days = **Exact Unused Leave Compensation (EUR)** + final pro-rata month salary days, displayed cleanly in `tabular-nums`.
   - **Automated Security & IT Revocation Checklist:**
     - Automatically pulls the employee's exact assigned tools & hardware from their record (`Google Workspace`, `Slack`, `HubSpot CRM`, `MacBook Pro M3 - SN #C02X...`, `Office Keycard #44`).
     - Splits into:
       - `Auto-Scheduled on Last Day 18:00`: Suspend SSO/Email, revoke Slack/GitHub/CRM tokens, forward client emails to Head of Sales.
       - `Human Verification Required`: Physical laptop return, office keycard return, signed termination act.
   - **Drafted Exit Documents:**
     - Formal Termination Notice / Exit Handover Summary (EN & RO) with Print / Copy options.
3. **Human Gate (HITL):**
   - Manager/IT checks the physical asset return checkboxes (`Laptop returned`, `Keycard returned`) and clicks **"Finalize Offboarding & Schedule Revocations"**.
   - **Immediate State Updates:**
     - Employee status changes to `Offboarded` (`active` headcount decrements).
     - All automated IT revocation webhook events + Finance liquidation summary appear in the Outbox and Audit Log.

### 4.5 High-Impact Enhancements (Built Into Scope)
Keep the primary navigation clean (5 routes max) while integrating these practical features that prove full HR replacement without bloat:
1. **Employee Self-Service Mode (`/leave` Switch: `Employee Request` vs. `Manager Console`):**
   - Instead of requiring an HR coordinator to re-type requests, employees submit leave directly in natural language (or via a simulated Slack/Telegram slash-command input) and receive instant balance + conflict feedback before it even hits the Manager approval queue.
2. **Probation Tracking & Automated Milestone Reminders (`/` & `/directory`):**
   - Newly hired employees automatically receive a 90-day probation countdown and scheduled automated check-in milestones (Day 30 setup verification, Day 80 manager probation review alert) surfaced directly in the Command Center.
3. **Real Downloadable Artifacts (`.ics` Calendar Invites, A4 Print Views & `.md`/`.txt` Exports):**
   - Approving a leave request generates a valid downloadable `.ics` calendar file (`BEGIN:VCALENDAR...`) ready for Google Calendar or Outlook.
   - Offer Letters and Termination Notices include clean `@media print` A4 formatting plus one-click `.txt`/`.md` download.
4. **Live HR Policy & Balance Assistant (Zero-Hallucination Q&A Widget):**
   - A compact collapsible drawer/widget answering employee questions (*"How many days do I have left?"*, *"Can I take leave Aug 10-14?"*, *"What documents are needed for onboarding?"*) strictly grounded in the live employee state and company policy rules.

---

## 5. UX/UI Design System & Anti-AI-Slop Standards

1. **Aesthetic Direction: Crisp Swiss-Precision HR Operations SaaS**
   - **Palette (Light-Mode Executive Cockpit):**
     - Background canvas: `#F8FAFC` (Slate 50)
     - Surface cards: `#FFFFFF` with crisp `1px solid #E2E8F0` borders and subtle `0 1px 2px rgba(15, 23, 42, 0.04)` elevation
     - Primary text: `#0F172A` (Slate 900); secondary text: `#475569` (Slate 600)
     - Primary action accent: `#2563EB` (Cobalt 600)
     - Semantic status colors:
       - `AUTO / APPROVED`: Emerald `#059669` on `#ECFDF5`
       - `HUMAN GATE / CONFLICT`: Amber `#D97706` on `#FFFBEB`
       - `REJECT / REVOKE / CRITICAL`: Rose `#E11D48` on `#FFF1F2`
   - **Typography:**
     - UI Sans: `Inter` or `Plus Jakarta Sans` via `next/font/google`
     - Monospace (IDs, JSON webhook payloads, dates, financial calculations): `JetBrains Mono` with `font-variant-numeric: tabular-nums`
2. **Strict Layout & Wrapping Invariants:**
   - Every button, navigation tab, status pill, and action trigger MUST enforce `white-space: nowrap; flex-shrink: 0;` — button labels must NEVER wrap across two lines.
   - Zero overlapping elements, zero horizontal overflow across `375px` mobile, `768px` tablet, `1024px` laptop, and `1440px` desktop.
   - Zero AI-slop clutter: no decorative `01 / 02 / 03` eyebrow badges, no glowing neon blobs, no fake marketing fluff copy. Every panel must display real interactive operational data.
   - Keyboard accessible focus rings (`focus-visible:ring-2`) and WCAG AA contrast throughout.

---

## 6. Romanian / English i18n Dictionary Guidelines

Because all code identifiers, comments, and commits must stay in **English**, store Romanian UI translations cleanly inside `src/lib/i18n/ro.ts` and English in `src/lib/i18n/en.ts`.
- Header includes a clean `[ EN | RO ]` segmented toggle (`whitespace-nowrap`).
- Key Romanian domain terms to use accurately (no machine-translated awkwardness):
  - `Angajare & Onboarding`
  - `Concedii & Suprapuneri`
  - `Plecare & Lichidare`
  - `Automat (AI / Reguli)` vs. `Necesită aprobare umană`
  - `Zile de concediu disponibile` / `Acoperire echipă` / `Conflict de suprapunere`
  - `Compensație concediu nefolosit` / `Revocare accese IT`
  - `Aprobă și lansează` / `Respinge cu date alternative`

---

## 7. Multi-Phase Execution Roadmap for the Builder Agent

### Phase 1: Project Scaffolding & Domain Engine
1. Initialize Next.js App Router + TypeScript + Tailwind CSS in `B:\workgit\hr-autopilot`.
2. Implement `src/lib/storage/types.ts` (Zod schemas) and `src/lib/data/seed.ts` (12 employees, 3 departments, leave history, 3 candidate presets).
3. Implement pure domain logic:
   - `calendar.ts`: working days calculator excluding weekends & holidays.
   - `leave-engine.ts`: balance validation, per-department overlap calculation, alternative date suggestion.
   - `liquidation.ts`: pro-rata leave accrual + unused leave payout math.
   - `workflows.ts`: onboarding & offboarding checklist generators + offer/termination document builders.
4. Write `vitest` unit tests covering all domain calculations and edge cases. Verify 100% pass.

### Phase 2: AI Parsing Endpoints & Deterministic Fallback
1. Implement `src/lib/ai/client.ts` supporting OpenAI / Gemini / Anthropic (env vars OR optional request headers from BYOK Settings modal) with strict Zod output validation.
2. Implement `src/lib/ai/fallback.ts` so raw CV text, natural-language English/Romanian leave requests, and offboarding summaries parse accurately even with zero API keys configured.
3. Build `/api/ai/parse-candidate`, `/api/ai/parse-leave`, `/api/ai/draft-offboarding`, and `/api/health`.
4. Add unit tests for the fallback NLP parser (both EN and RO inputs).

### Phase 3: Executive UI, i18n & Human-in-the-Loop Flows
1. Implement `src/lib/i18n/en.ts` and `src/lib/i18n/ro.ts` with complete parity.
2. Build `AppShell` (navigation, `[EN | RO]` toggle, AI Mode badge, `Reset Demo` button, `2-Min Video Guide` checklist drawer, BYOK Settings modal).
3. Build all 5 routes (`/`, `/onboarding`, `/leave`, `/offboarding`, `/directory`) with real-time state updates, printable offer/exit documents, interactive team leave calendar, and simulated Slack/Email/Webhook Outbox.

### Phase 4: Visual Polish, Verification & Vercel Deployment
1. Run `npm run build` and `npm test` — assert zero TypeScript, ESLint, or test errors.
2. Verify responsive layout and zero text-wrapping/overflow at `375x812` and `1440x900` using Playwright/Puppeteer, and run accessibility check.
3. Verify all 3 core flows end-to-end in the live browser (switching to **RO** mode as well to confirm zero missing translations or broken wrapping!).
4. Deploy to Vercel (`mtlg-dev` team) with Deployment Protection disabled for the public URL so evaluators can open and test it immediately.

---

## 8. 2-Minute Video Recording Script (Ready for Submission)

Use this exact flow after switching the app UI to **RO** (`01:45 - 01:55` total):

- **0:00 - 0:20 | Intro & Architecture (Command Center `/`)**
  - Show the dashboard, active team (11 active + HR specialist on maternity leave), and point to the **Automat (AI) vs. Decizie Umană** matrix.
  - Explain: *"Am construit HR Autopilot ca să preia 80% din munca repetitivă a HR-ului, lăsând la om doar aprobările de 1 click."*
- **0:20 - 0:55 | Flow 1: Angajarea (`/onboarding`)**
  - Click a candidate preset -> click **Analizează & Generează Onboarding** -> show extracted profile, budget check, auto-drafted Offer Letter, and auto-queued IT provisioning tasks -> click **Aprobă și lansează** -> show employee added & Slack/Email notification logged.
- **0:55 - 1:30 | Flow 2: Concediile (`/leave`)**
  - Load the overlap preset for *Vladislav Rusu (10-14 august)* -> click **Verifică eligibilitate & conflicte** -> show automatic balance check + red department overlap warning (Radu & Elena already off -> 40% Engineering coverage) + suggested alternative dates -> approve/reject and show calendar & balance update live.
- **1:30 - 1:55 | Flow 3: Plecarea (`/offboarding`)**
  - Select *Cristina Bivol*, set departure date -> show automatic unused-leave payout calculation, IT access revocation checklist (Google Workspace, Slack, CRM), and drafted termination notice -> check physical hardware return -> click **Finalizează plecarea** -> show Audit Trail & headcount updated.
