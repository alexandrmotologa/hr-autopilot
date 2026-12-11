import {
  CandidatePreset,
  CompanyPolicy,
  Employee,
  EmployeeSchema,
  HrAppState,
  LeavePreset,
  LeaveRequest,
} from "../storage/types";
import { z } from "zod";
import { buildProbationMilestones } from "../domain/workflows";

export const DEFAULT_POLICY: CompanyPolicy = {
  companyName: "NordicSoft Operations",
  annualLeaveStandardDays: 21,
  coverageWarningThresholdPercent: 70,
  dailyDivisor: 21.75,
  probationDays: 90,
  departmentSalaryBands: {
    Engineering: { min: 2200, max: 3900 },
    "Sales & Growth": { min: 1300, max: 3200 },
    "Operations & Finance": { min: 1200, max: 2600 },
  },
};

const victoriaProbation = buildProbationMilestones("2026-07-01", "emp-12", 90);

export const SEED_EMPLOYEES: Employee[] = (
  [
  // Engineering (5 employees)
  {
    id: "emp-1",
    fullName: "Radu Cebotari",
    email: "radu.cebotari@nordicsoft.md",
    role: "Senior Backend Engineer",
    department: "Engineering",
    monthlySalaryEur: 3200,
    startDate: "2023-03-15",
    status: "active",
    contractType: "Full-Time CIM",
    annualLeaveTotal: 21,
    annualLeaveRemaining: 14,
    annualLeaveUsedYtd: 7,
    managerName: "Alina Lungu",
    tools: ["Google Workspace", "Slack", "GitHub Org", "Jira", "AWS Staging"],
    hardware: [
      { id: "hw-1", name: "MacBook Pro 14 M3", serialNumber: "SN-C02RC910" },
      { id: "hw-2", name: "Office Keycard #12", serialNumber: "KEY-012" },
    ],
    skills: ["Node.js", "PostgreSQL", "Go", "Docker"],
  },
  {
    id: "emp-2",
    fullName: "Elena Moraru",
    email: "elena.moraru@nordicsoft.md",
    role: "Frontend Engineer",
    department: "Engineering",
    monthlySalaryEur: 2600,
    startDate: "2024-01-10",
    status: "active",
    contractType: "Full-Time CIM",
    annualLeaveTotal: 21,
    annualLeaveRemaining: 16,
    annualLeaveUsedYtd: 5,
    managerName: "Alina Lungu",
    tools: ["Google Workspace", "Slack", "GitHub Org", "Figma", "Vercel"],
    hardware: [
      { id: "hw-3", name: "MacBook Air M3", serialNumber: "SN-C02EM441" },
      { id: "hw-4", name: "Office Keycard #18", serialNumber: "KEY-018" },
    ],
    skills: ["React", "TypeScript", "Next.js", "Tailwind CSS"],
  },
  {
    id: "emp-3",
    fullName: "Vladislav Rusu",
    email: "vladislav.rusu@nordicsoft.md",
    role: "QA Automation Engineer",
    department: "Engineering",
    monthlySalaryEur: 2100,
    startDate: "2024-06-01",
    status: "active",
    contractType: "Full-Time CIM",
    annualLeaveTotal: 21,
    annualLeaveRemaining: 18,
    annualLeaveUsedYtd: 3,
    managerName: "Alina Lungu",
    tools: ["Google Workspace", "Slack", "GitHub Org", "Jira", "Playwright Cloud"],
    hardware: [
      { id: "hw-5", name: "MacBook Pro 14 M2", serialNumber: "SN-C02VR209" },
      { id: "hw-6", name: "Office Keycard #24", serialNumber: "KEY-024" },
    ],
    skills: ["Playwright", "Vitest", "TypeScript", "CI/CD"],
  },
  {
    id: "emp-4",
    fullName: "Dumitru Pascal",
    email: "dumitru.pascal@nordicsoft.md",
    role: "DevOps Engineer",
    department: "Engineering",
    monthlySalaryEur: 2900,
    startDate: "2022-09-01",
    status: "active",
    contractType: "Full-Time CIM",
    annualLeaveTotal: 21,
    annualLeaveRemaining: 11,
    annualLeaveUsedYtd: 10,
    managerName: "Alina Lungu",
    tools: ["Google Workspace", "Slack", "GitHub Org", "AWS Production", "Terraform"],
    hardware: [
      { id: "hw-7", name: "ThinkPad X1 Carbon", serialNumber: "SN-LNV8831" },
      { id: "hw-8", name: "YubiKey 5C NFC", serialNumber: "YK-55402" },
    ],
    skills: ["Kubernetes", "Terraform", "AWS", "Linux"],
  },
  {
    id: "emp-5",
    fullName: "Alina Lungu",
    email: "alina.lungu@nordicsoft.md",
    role: "Tech Lead",
    department: "Engineering",
    monthlySalaryEur: 3800,
    startDate: "2021-05-12",
    status: "active",
    contractType: "Full-Time CIM",
    annualLeaveTotal: 21,
    annualLeaveRemaining: 9,
    annualLeaveUsedYtd: 12,
    tools: ["Google Workspace", "Slack", "GitHub Org", "Jira", "Vercel", "AWS Production"],
    hardware: [
      { id: "hw-9", name: "MacBook Pro 16 M3 Max", serialNumber: "SN-C02AL004" },
      { id: "hw-10", name: "Office Keycard #03", serialNumber: "KEY-003" },
    ],
    skills: ["System Architecture", "TypeScript", "Go", "Engineering Management"],
  },

  // Sales & Growth (4 employees)
  {
    id: "emp-6",
    fullName: "Cristina Bivol",
    email: "cristina.bivol@nordicsoft.md",
    role: "Account Executive",
    department: "Sales & Growth",
    monthlySalaryEur: 1900,
    startDate: "2023-11-01",
    status: "active",
    contractType: "Full-Time CIM",
    annualLeaveTotal: 21,
    annualLeaveRemaining: 12,
    annualLeaveUsedYtd: 9,
    managerName: "Igor Sava",
    tools: ["Google Workspace", "Slack", "HubSpot CRM", "DocuSign"],
    hardware: [
      { id: "hw-11", name: "MacBook Pro M3", serialNumber: "SN-C02X9012" },
      { id: "hw-12", name: "Office Keycard #44", serialNumber: "KEY-044" },
    ],
    skills: ["B2B Sales", "HubSpot", "Contract Negotiation"],
  },
  {
    id: "emp-7",
    fullName: "Mihai Cojocaru",
    email: "mihai.cojocaru@nordicsoft.md",
    role: "Business Development Representative",
    department: "Sales & Growth",
    monthlySalaryEur: 1400,
    startDate: "2025-02-01",
    status: "active",
    contractType: "Full-Time CIM",
    annualLeaveTotal: 21,
    annualLeaveRemaining: 19,
    annualLeaveUsedYtd: 2,
    managerName: "Igor Sava",
    tools: ["Google Workspace", "Slack", "HubSpot CRM", "Apollo"],
    hardware: [
      { id: "hw-13", name: "MacBook Air M2", serialNumber: "SN-C02MC712" },
      { id: "hw-14", name: "Office Keycard #47", serialNumber: "KEY-047" },
    ],
    skills: ["Outbound Prospecting", "HubSpot", "Lead Qualification"],
  },
  {
    id: "emp-8",
    fullName: "Daria Popa",
    email: "daria.popa@nordicsoft.md",
    role: "Customer Success Manager",
    department: "Sales & Growth",
    monthlySalaryEur: 1650,
    startDate: "2024-04-15",
    status: "active",
    contractType: "Full-Time CIM",
    annualLeaveTotal: 21,
    annualLeaveRemaining: 15,
    annualLeaveUsedYtd: 6,
    managerName: "Igor Sava",
    tools: ["Google Workspace", "Slack", "HubSpot CRM", "Intercom"],
    hardware: [
      { id: "hw-15", name: "MacBook Air M2", serialNumber: "SN-C02DP309" },
      { id: "hw-16", name: "Office Keycard #39", serialNumber: "KEY-039" },
    ],
    skills: ["Customer Retention", "Intercom", "Account Onboarding"],
  },
  {
    id: "emp-9",
    fullName: "Igor Sava",
    email: "igor.sava@nordicsoft.md",
    role: "Head of Sales",
    department: "Sales & Growth",
    monthlySalaryEur: 3100,
    startDate: "2022-02-01",
    status: "active",
    contractType: "Full-Time CIM",
    annualLeaveTotal: 21,
    annualLeaveRemaining: 8,
    annualLeaveUsedYtd: 13,
    tools: ["Google Workspace", "Slack", "HubSpot CRM", "DocuSign", "Looker"],
    hardware: [
      { id: "hw-17", name: "MacBook Pro 14 M3", serialNumber: "SN-C02IS118" },
      { id: "hw-18", name: "Office Keycard #05", serialNumber: "KEY-005" },
    ],
    skills: ["Revenue Strategy", "Enterprise Sales", "Team Leadership"],
  },

  // Operations & Finance (3 employees)
  {
    id: "emp-10",
    fullName: "Natalia Gherasim",
    email: "natalia.gherasim@nordicsoft.md",
    role: "HR Specialist",
    department: "Operations & Finance",
    monthlySalaryEur: 1800,
    startDate: "2023-01-16",
    status: "on_maternity_leave",
    contractType: "Full-Time CIM",
    annualLeaveTotal: 21,
    annualLeaveRemaining: 21,
    annualLeaveUsedYtd: 0,
    managerName: "Sergiu Lungu",
    tools: ["Google Workspace", "Slack", "BambooHR Archive", "1C Payroll"],
    hardware: [
      { id: "hw-19", name: "MacBook Air M2", serialNumber: "SN-C02NG602" },
    ],
    skills: ["Labor Code MD", "Payroll", "Recruitment", "Onboarding"],
  },
  {
    id: "emp-11",
    fullName: "Sergiu Lungu",
    email: "sergiu.lungu@nordicsoft.md",
    role: "Finance Controller",
    department: "Operations & Finance",
    monthlySalaryEur: 2400,
    startDate: "2023-07-01",
    status: "active",
    contractType: "Full-Time CIM",
    annualLeaveTotal: 21,
    annualLeaveRemaining: 13,
    annualLeaveUsedYtd: 8,
    tools: ["Google Workspace", "Slack", "1C Payroll", "Xero", "Banking Token"],
    hardware: [
      { id: "hw-20", name: "Dell Latitude 7440", serialNumber: "SN-DL7440-9" },
      { id: "hw-21", name: "Office Keycard #08", serialNumber: "KEY-008" },
    ],
    skills: ["Financial Reporting", "Payroll Compliance", "Taxation"],
  },
  {
    id: "emp-12",
    fullName: "Victoria Ursu",
    email: "victoria.ursu@nordicsoft.md",
    role: "Operations Coordinator",
    department: "Operations & Finance",
    monthlySalaryEur: 1700,
    startDate: "2026-07-01",
    status: "active",
    contractType: "Full-Time CIM",
    annualLeaveTotal: 21,
    annualLeaveRemaining: 17,
    annualLeaveUsedYtd: 0,
    managerName: "Sergiu Lungu",
    tools: ["Google Workspace", "Slack", "Notion", "Linear"],
    hardware: [
      { id: "hw-22", name: "MacBook Air M2", serialNumber: "SN-C02VU519" },
      { id: "hw-23", name: "Office Keycard #31", serialNumber: "KEY-031" },
    ],
    skills: ["Vendor Operations", "Office Management", "Process Documentation"],
    probationEndDate: victoriaProbation.probationEndDate,
    probationMilestones: victoriaProbation.milestones,
  },
] as Array<z.input<typeof EmployeeSchema>>
).map((emp) => EmployeeSchema.parse(emp));

export const SEED_LEAVE_REQUESTS: LeaveRequest[] = [
  {
    id: "lv-101",
    employeeId: "emp-1",
    employeeName: "Radu Cebotari",
    department: "Engineering",
    leaveType: "annual",
    startDate: "2026-08-10",
    endDate: "2026-08-14",
    businessDays: 5,
    reason: "Summer family vacation in Romania",
    submittedVia: "employee_self_service",
    status: "approved",
    verdict: "AUTO_ELIGIBLE",
    balanceBefore: 19,
    balanceAfter: 14,
    overlapCount: 0,
    overlappingEmployeeNames: [],
    coveragePercent: 80,
    suggestedDates: [],
    decidedBy: "Alina Lungu",
    decidedAt: "2026-07-18T10:15:00Z",
    createdAt: "2026-07-18T09:40:00Z",
  },
  {
    id: "lv-102",
    employeeId: "emp-2",
    employeeName: "Elena Moraru",
    department: "Engineering",
    leaveType: "annual",
    startDate: "2026-08-11",
    endDate: "2026-08-13",
    businessDays: 3,
    reason: "Short mountain break",
    submittedVia: "employee_self_service",
    status: "approved",
    verdict: "NEEDS_MANAGER_REVIEW",
    balanceBefore: 19,
    balanceAfter: 16,
    overlapCount: 1,
    overlappingEmployeeNames: ["Radu Cebotari"],
    coveragePercent: 60,
    suggestedDates: [],
    decidedBy: "Alina Lungu",
    decidedAt: "2026-07-22T14:20:00Z",
    createdAt: "2026-07-22T11:00:00Z",
  },
  {
    id: "lv-103",
    employeeId: "emp-7",
    employeeName: "Mihai Cojocaru",
    department: "Sales & Growth",
    leaveType: "annual",
    startDate: "2026-09-14",
    endDate: "2026-09-18",
    businessDays: 5,
    reason: "Annual family trip",
    submittedVia: "slash_command",
    status: "pending",
    verdict: "AUTO_ELIGIBLE",
    balanceBefore: 19,
    balanceAfter: 14,
    overlapCount: 0,
    overlappingEmployeeNames: [],
    coveragePercent: 75,
    suggestedDates: [],
    createdAt: "2026-08-02T08:30:00Z",
  },
  {
    id: "lv-104",
    employeeId: "emp-8",
    employeeName: "Daria Popa",
    department: "Sales & Growth",
    leaveType: "annual",
    startDate: "2026-07-06",
    endDate: "2026-07-08",
    businessDays: 3,
    reason: "Personal family event",
    submittedVia: "manager_console",
    status: "approved",
    verdict: "AUTO_ELIGIBLE",
    balanceBefore: 18,
    balanceAfter: 15,
    overlapCount: 0,
    overlappingEmployeeNames: [],
    coveragePercent: 75,
    suggestedDates: [],
    decidedBy: "Igor Sava",
    decidedAt: "2026-06-28T16:10:00Z",
    createdAt: "2026-06-28T12:00:00Z",
  },
];

export const CANDIDATE_PRESETS: CandidatePreset[] = [
  {
    id: "cand-andrei",
    labelEn: "Andrei Munteanu (Full-Stack TS)",
    labelRo: "Andrei Munteanu (Full-Stack TS)",
    rawText: `Candidate: Andrei Munteanu
Email: andrei.munteanu.dev@gmail.com
Target Role: Full-Stack TypeScript Developer
Department: Engineering
Expected Compensation: 2,800 EUR gross / month (Full-Time CIM)
Available Start Date: 2026-09-01
Summary: 4.5 years building SaaS web platforms with Next.js, TypeScript, Node.js, PostgreSQL, and Docker. Previously led payment reconciliation integrations at a fintech team in Chisinau.`,
    rawTextRo: `Candidat: Andrei Munteanu
Email: andrei.munteanu.dev@gmail.com
Funcție propusă: Full-Stack TypeScript Developer
Departament: Engineering
Salariu așteptat: 2,800 EUR brut / lună (Full-Time CIM)
Data disponibilă de început: 2026-09-01
Rezumat: 4.5 ani experiență în construirea platformelor web SaaS cu Next.js, TypeScript, Node.js, PostgreSQL și Docker. Anterior a condus integrările de reconciliere a plăților într-o echipă fintech din Chișinău.`,
  },
  {
    id: "cand-maria",
    labelEn: "Maria Cazacu (Performance Marketing)",
    labelRo: "Maria Cazacu (Marketing Performant)",
    rawText: `Maria Cazacu - LinkedIn Profile Export
Role: Performance Marketing Specialist
Department: Sales & Growth
Salary expectation: 1,950 EUR/month (Full-Time CIM)
Start date: 2026-08-25
Skills: Paid Acquisition, Google Ads, Meta Ads, HubSpot Attribution, GA4, Conversion Analytics
Notes: Managed 45k EUR monthly B2B SaaS ad spend with 3.2x pipeline ROI.`,
    rawTextRo: `Maria Cazacu - Export Profil LinkedIn
Funcție: Performance Marketing Specialist
Departament: Sales & Growth
Salariu așteptat: 1,950 EUR / lună (Full-Time CIM)
Data de început: 2026-08-25
Competențe: Paid Acquisition, Google Ads, Meta Ads, HubSpot Attribution, GA4, Conversion Analytics
Notițe: A administrat bugete lunare de 45.000 EUR pe campanii B2B SaaS cu ROI 3.2x.`,
  },
  {
    id: "cand-bogdan",
    labelEn: "Bogdan Vieru (Support & QA)",
    labelRo: "Bogdan Vieru (Suport & QA)",
    rawText: `Recruiter Note: Bogdan Vieru
Position: Junior Support & QA Specialist
Team: Operations & Finance
Monthly Salary: 1,250 EUR (Full-Time CIM)
Earliest Start: 2026-09-08
Core Skills: Manual QA, API Testing, Postman, Intercom Support, Notion Documentation
Contact: bogdan.vieru99@mail.md`,
    rawTextRo: `Notiță Recruiter: Bogdan Vieru
Funcție: Junior Support & QA Specialist
Departament: Operations & Finance
Salariu lunar: 1,250 EUR (Full-Time CIM)
Data de început: 2026-09-08
Competențe cheie: Manual QA, API Testing, Postman, Intercom Support, Notion Documentation
Contact: bogdan.vieru99@mail.md`,
  },
];

export const LEAVE_PRESETS: LeavePreset[] = [
  {
    id: "leave-conflict",
    employeeId: "emp-3",
    labelEn: "Conflict Demo: Vladislav Aug 10-14",
    labelRo: "Demo Conflict: Vladislav 10-14 august",
    rawTextEn: "Need annual leave Aug 10 - Aug 14 for a family trip",
    rawTextRo: "Vreau concediu anual 10-14 august pentru o călătorie cu familia",
    kind: "conflict",
  },
  {
    id: "leave-clean",
    employeeId: "emp-3",
    labelEn: "Clean Auto-Eligible: Vladislav Sept 21-23",
    labelRo: "Demo Eligibil Auto: Vladislav 21-23 sept",
    rawTextEn: "/leave Sept 21 - Sept 23 taking 3 days off for personal errands",
    rawTextRo: "/concediu 21-23 septembrie 3 zile libere pentru treburi personale",
    kind: "clean",
  },
];

export function createSeedState(): HrAppState {
  return {
    version: 1,
    locale: "en",
    employees: SEED_EMPLOYEES.map((e) => ({
      ...e,
      tools: [...e.tools],
      hardware: e.hardware.map((h) => ({ ...h })),
      skills: [...e.skills],
      probationMilestones: (e.probationMilestones ?? []).map((m) => ({ ...m })),
    })),
    leaveRequests: SEED_LEAVE_REQUESTS.map((l) => ({
      ...l,
      overlappingEmployeeNames: [...l.overlappingEmployeeNames],
      suggestedDates: l.suggestedDates.map((s) => ({ ...s })),
    })),
    auditLog: [
      {
        id: "aud-1",
        timestamp: "2026-08-02T08:31:00Z",
        actor: "AI_AUTOPILOT",
        actorName: "HR Autopilot Engine",
        workflow: "leave",
        summaryEn:
          "Parsed slash command leave request from Mihai Cojocaru (Sept 14-18, 5 working days). Verified 75% Sales coverage and queued as Auto-eligible.",
        summaryRo:
          "Cerere de concediu parsată din comandă rapidă pentru Mihai Cojocaru (14-18 sept, 5 zile lucrătoare). Acoperire Sales 75%, marcat Eligibil automat.",
        minutesSaved: 20,
      },
      {
        id: "aud-2",
        timestamp: "2026-07-22T14:20:00Z",
        actor: "HUMAN_APPROVED",
        actorName: "Alina Lungu (Tech Lead)",
        workflow: "leave",
        summaryEn:
          "Approved Elena Moraru leave (Aug 11-13) after reviewing Engineering overlap with Radu Cebotari (60% team coverage).",
        summaryRo:
          "Aprobat concediul pentru Elena Moraru (11-13 aug) după verificarea suprapunerii cu Radu Cebotari (acoperire Engineering 60%).",
        minutesSaved: 18,
      },
      {
        id: "aud-3",
        timestamp: "2026-07-18T10:15:00Z",
        actor: "HUMAN_APPROVED",
        actorName: "Alina Lungu (Tech Lead)",
        workflow: "leave",
        summaryEn:
          "Approved Radu Cebotari annual leave (Aug 10-14, 5 working days). Deducted from balance (19 -> 14 days).",
        summaryRo:
          "Aprobat concediul anual pentru Radu Cebotari (10-14 aug, 5 zile lucrătoare). Sold actualizat (19 -> 14 zile).",
        minutesSaved: 20,
      },
      {
        id: "aud-4",
        timestamp: "2026-07-01T09:00:00Z",
        actor: "SYSTEM_RULE",
        actorName: "HR Autopilot Rules",
        workflow: "onboarding",
        summaryEn:
          "Activated maternity leave coverage mode for Natalia Gherasim and scheduled 90-day probation milestones for Victoria Ursu.",
        summaryRo:
          "Activat modul de acoperire concediu de maternitate pentru Natalia Gherasim și programat etapele perioadei de probă (90 zile) pentru Victoria Ursu.",
        minutesSaved: 45,
      },
    ],
    outbox: [
      {
        id: "out-1",
        timestamp: "2026-08-02T08:31:00Z",
        channel: "slack",
        recipient: "#sales-approvals",
        subject: "Leave Request Pending: Mihai Cojocaru (Sept 14-18)",
        subjectRo: "Cerere concediu în așteptare: Mihai Cojocaru (14-18 sept)",
        bodyPreview:
          "AUTO_ELIGIBLE: 5 business days requested. Balance 19 -> 14 days. Sales coverage remains 75%.",
        bodyPreviewRo:
          "ELIGIBIL AUTO: 5 zile lucrătoare solicitate. Sold 19 -> 14 zile. Acoperirea Sales rămâne 75%.",
        payloadJson: {
          channel: "#sales-approvals",
          employee: "Mihai Cojocaru",
          dates: "2026-09-14 to 2026-09-18",
          verdict: "AUTO_ELIGIBLE",
          coveragePercent: 75,
        },
        deliveryStatus: "logged_local",
        workflow: "leave",
      },
      {
        id: "out-2",
        timestamp: "2026-07-22T14:20:00Z",
        channel: "email",
        recipient: "elena.moraru@nordicsoft.md",
        subject: "Leave Approved: Aug 11 - Aug 13, 2026",
        subjectRo: "Concediu aprobat: 11 - 13 aug 2026",
        bodyPreview:
          "Your 3-day annual leave request was approved by Alina Lungu. Calendar invite (.ics) attached.",
        bodyPreviewRo:
          "Cererea ta de concediu anual (3 zile) a fost aprobată de Alina Lungu. Invitația de calendar (.ics) este atașată.",
        payloadJson: {
          to: "elena.moraru@nordicsoft.md",
          approvedBy: "Alina Lungu",
          businessDays: 3,
          remainingBalance: 16,
        },
        deliveryStatus: "logged_local",
        workflow: "leave",
      },
    ],
    policy: {
      ...DEFAULT_POLICY,
      departmentSalaryBands: {
        Engineering: { ...DEFAULT_POLICY.departmentSalaryBands.Engineering },
        "Sales & Growth": { ...DEFAULT_POLICY.departmentSalaryBands["Sales & Growth"] },
        "Operations & Finance": { ...DEFAULT_POLICY.departmentSalaryBands["Operations & Finance"] },
      },
    },
    metrics: {
      automatedTasksCount: 14,
      minutesSavedTotal: 345,
    },
  };
}
