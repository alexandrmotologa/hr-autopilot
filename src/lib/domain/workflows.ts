import {
  BudgetBandCheck,
  CompanyPolicy,
  Department,
  Employee,
  HardwareAsset,
  LeaveRequest,
  LiquidationResult,
  Locale,
  OffboardingTask,
  OnboardingTask,
  ParsedCandidate,
  ProbationMilestone,
  TerminationReason,
} from "../storage/types";
import { addDaysIso } from "./calendar";

export type WorkstationKit = "macbook" | "thinkpad" | "byod";

/**
 * Resolves the active manager/lead for a department from live company roster.
 */
export function resolveDepartmentApprover(
  employees: Employee[],
  department: Department
): string {
  const active = employees.filter((e) => e.status === "active");
  const deptSenior = active.find(
    (e) =>
      e.department === department &&
      /\b(head|lead|director|controller)\b/i.test(e.role)
  );
  if (deptSenior) return deptSenior.fullName;

  const deptManager = active.find(
    (e) => e.department === department && /\bmanager\b/i.test(e.role)
  );
  if (deptManager) return deptManager.fullName;

  const deptMember = active.find((e) => e.department === department);
  if (deptMember) return deptMember.fullName;

  const fallbackLead = active.find((e) =>
    /\b(head|lead|director|controller|manager)\b/i.test(e.role)
  );
  return fallbackLead?.fullName ?? "Operations Lead";
}

export function buildOnboardingHardware(
  empId: string,
  kit: WorkstationKit
): HardwareAsset[] {
  const suffix = empId.slice(-4).toUpperCase();
  if (kit === "byod") {
    return [];
  }
  if (kit === "thinkpad") {
    return [
      {
        id: `hw-${empId}-1`,
        name: "ThinkPad X1 Carbon",
        serialNumber: `SN-TP-${suffix}`,
        returned: false,
      },
      {
        id: `hw-${empId}-2`,
        name: "YubiKey 5C NFC",
        serialNumber: `YK-${suffix}`,
        returned: false,
      },
    ];
  }
  return [
    {
      id: `hw-${empId}-1`,
      name: "MacBook Pro 14 M3",
      serialNumber: `SN-NEW-${suffix}`,
      returned: false,
    },
    {
      id: `hw-${empId}-2`,
      name: "Office Keycard (Queued)",
      serialNumber: `KEY-${empId.slice(-3).toUpperCase()}`,
      returned: false,
    },
  ];
}

export function checkSalaryBudgetBand(
  department: Department,
  salaryEur: number,
  policy: CompanyPolicy
): BudgetBandCheck {
  const band = policy.departmentSalaryBands[department];
  if (salaryEur < band.min) {
    return {
      withinBand: false,
      minEur: band.min,
      maxEur: band.max,
      status: "below_band",
    };
  }
  if (salaryEur > band.max) {
    return {
      withinBand: false,
      minEur: band.min,
      maxEur: band.max,
      status: "above_band",
    };
  }
  return {
    withinBand: true,
    minEur: band.min,
    maxEur: band.max,
    status: "within_band",
  };
}

export function buildProbationMilestones(
  startDate: string,
  employeeId: string,
  probationDays = 90
): { probationEndDate: string; milestones: ProbationMilestone[] } {
  const probationEndDate = addDaysIso(startDate, probationDays);
  const check1Day = probationDays <= 45 ? Math.max(7, Math.round(probationDays / 2)) : 30;
  const finalEvalDay = Math.max(check1Day + 5, probationDays - 10);
  const daysBeforeEnd = Math.max(0, probationDays - finalEvalDay);

  return {
    probationEndDate,
    milestones: [
      {
        id: `${employeeId}-prob-${check1Day}`,
        day: check1Day,
        dueDate: addDaysIso(startDate, check1Day),
        titleEn: `Day ${check1Day}: onboarding & system access check`,
        titleRo: `Ziua ${check1Day}: verificare integrare și accese sisteme`,
        completed: false,
      },
      {
        id: `${employeeId}-prob-${finalEvalDay}`,
        day: finalEvalDay,
        dueDate: addDaysIso(startDate, finalEvalDay),
        titleEn: `Day ${finalEvalDay}: final manager review (${daysBeforeEnd}d before end)`,
        titleRo: `Ziua ${finalEvalDay}: evaluare manager (cu ${daysBeforeEnd} zile înainte de termen)`,
        completed: false,
      },
    ],
  };
}

export function buildOnboardingTasks(
  candidate: ParsedCandidate,
  kit: WorkstationKit = "macbook"
): OnboardingTask[] {
  const deptChannel =
    candidate.department === "Engineering"
      ? "#engineering"
      : candidate.department === "Sales & Growth"
        ? "#sales-growth"
        : "#operations";

  const toolTask: OnboardingTask =
    candidate.department === "Engineering"
      ? {
          id: "ob-3",
          titleEn: "Provision GitHub organization, Jira, and AWS staging access",
          titleRo: "Configurare acces GitHub org, Jira și mediu staging AWS",
          owner: "System Auto-Queued",
          category: "account",
          completed: true,
          automated: true,
        }
      : candidate.department === "Sales & Growth"
        ? {
            id: "ob-3",
            titleEn: "Provision HubSpot CRM seat and Google Analytics access",
            titleRo: "Configurare cont HubSpot CRM și acces Google Analytics",
            owner: "System Auto-Queued",
            category: "account",
            completed: true,
            automated: true,
          }
        : {
            id: "ob-3",
            titleEn: "Provision ERP Finance portal and Notion workspace seat",
            titleRo: "Configurare acces portal ERP Financiar și Notion",
            owner: "System Auto-Queued",
            category: "account",
            completed: true,
            automated: true,
          };

  const hardwareTask: OnboardingTask =
    kit === "byod"
      ? {
          id: "ob-4",
          titleEn: "Send remote VPN & security profile setup guide (BYOD / own laptop)",
          titleRo: "Trimitere ghid VPN și securitate remote (BYOD / laptop propriu)",
          owner: "System Auto-Queued",
          category: "hardware",
          completed: true,
          automated: true,
        }
      : kit === "thinkpad"
        ? {
            id: "ob-4",
            titleEn: "Assign ThinkPad X1 Carbon workstation and YubiKey 5C NFC",
            titleRo: "Alocare laptop ThinkPad X1 Carbon și cheie YubiKey 5C NFC",
            owner: "IT / Manager Confirm",
            category: "hardware",
            completed: false,
            automated: false,
          }
        : {
            id: "ob-4",
            titleEn: "Assign MacBook Pro 14 M3 workstation and Office Keycard",
            titleRo: "Alocare laptop MacBook Pro 14 M3 și cartelă acces birou",
            owner: "IT / Manager Confirm",
            category: "hardware",
            completed: false,
            automated: false,
          };

  return [
    {
      id: "ob-1",
      titleEn: `Provision Google Workspace mailbox (${candidate.email})`,
      titleRo: `Creare cont Google Workspace (${candidate.email})`,
      owner: "System Auto-Queued",
      category: "account",
      completed: true,
      automated: true,
    },
    {
      id: "ob-2",
      titleEn: `Invite to Slack channels (#general, ${deptChannel}, #onboarding)`,
      titleRo: `Invitație pe canalele Slack (#general, ${deptChannel}, #onboarding)`,
      owner: "System Auto-Queued",
      category: "account",
      completed: true,
      automated: true,
    },
    toolTask,
    hardwareTask,
    {
      id: "ob-5",
      titleEn: "Schedule Day-1 welcome brief and Day-30 / Day-80 probation checks",
      titleRo: "Programare mesaj bun venit Ziua 1 și evaluări probă Ziua 30 / 80",
      owner: "System Auto-Queued",
      category: "hr",
      completed: true,
      automated: true,
    },
  ];
}

export function buildOffboardingTasks(employee: Employee): OffboardingTask[] {
  const tasks: OffboardingTask[] = [
    {
      id: "off-auto-sso",
      titleEn: `Auto-revoke Google Workspace SSO and ${employee.tools.join(", ")} tokens at 18:00`,
      titleRo: `Revocare automată SSO Google Workspace și tokenuri ${employee.tools.join(", ")} la 18:00`,
      phase: "auto_scheduled_1800",
      completed: true,
      automated: true,
    },
    {
      id: "off-auto-forward",
      titleEn: `Configure email forwarding from ${employee.email} to department lead`,
      titleRo: `Configurare redirecționare email de pe ${employee.email} către managerul de departament`,
      phase: "auto_scheduled_1800",
      completed: true,
      automated: true,
    },
  ];

  for (const asset of employee.hardware) {
    tasks.push({
      id: `off-hw-${asset.id}`,
      titleEn: `Confirm physical return: ${asset.name} (${asset.serialNumber})`,
      titleRo: `Confirmare predare fizică: ${asset.name} (${asset.serialNumber})`,
      phase: "human_verification",
      assetId: asset.id,
      completed: Boolean(asset.returned),
      automated: false,
    });
  }

  tasks.push({
    id: "off-human-act",
    titleEn: "Confirm signed exit handover act and final liquidation approval",
    titleRo: "Confirmare act predare-primire semnat și aprobare lichidare finală",
    phase: "human_verification",
    completed: false,
    automated: false,
  });

  return tasks;
}

export function buildOfferLetterText(
  candidate: ParsedCandidate,
  policy: CompanyPolicy,
  locale: Locale,
  issueDate = new Date().toISOString().slice(0, 10)
): string {
  const probationEnd = addDaysIso(candidate.startDate, policy.probationDays);
  if (locale === "ro") {
    return [
      `${policy.companyName.toUpperCase()} | OFERTĂ DE ANGAJARE`,
      `Data emiterii: ${issueDate}`,
      ``,
      `Către: ${candidate.fullName} (${candidate.email})`,
      `Funcția propusă: ${candidate.role}`,
      `Departament: ${candidate.department}`,
      `Tip contract: ${candidate.contractType}`,
      `Data de început: ${candidate.startDate}`,
      `Perioadă de probă: ${policy.probationDays} zile calendaristice (până la ${probationEnd})`,
      `Remunerație lunară brută: ${candidate.monthlySalaryEur.toLocaleString("en-US")} EUR`,
      `Concediu anual de odihnă: ${policy.annualLeaveStandardDays} zile lucrătoare / an`,
      ``,
      `Competențe validate:`,
      candidate.skills.map((s) => `- ${s}`).join("\n"),
      ``,
      `Pași următori:`,
      `1. Confirmarea acestei oferte prin aprobarea managerului de departament.`,
      `2. Alocarea automată a conturilor corporative și a echipamentului IT.`,
      `3. Semnarea contractului înainte de data de început.`,
      ``,
      `Aprobat spre emitere: Conducerea ${policy.companyName}`,
    ].join("\n");
  }

  return [
    `${policy.companyName.toUpperCase()} | EMPLOYMENT OFFER LETTER`,
    `Issue Date: ${issueDate}`,
    ``,
    `To: ${candidate.fullName} (${candidate.email})`,
    `Position: ${candidate.role}`,
    `Department: ${candidate.department}`,
    `Contract Type: ${candidate.contractType}`,
    `Start Date: ${candidate.startDate}`,
    `Probation Period: ${policy.probationDays} calendar days (ending ${probationEnd})`,
    `Monthly Gross Compensation: ${candidate.monthlySalaryEur.toLocaleString("en-US")} EUR`,
    `Annual Paid Leave: ${policy.annualLeaveStandardDays} working days / year`,
    ``,
    `Validated Competencies:`,
    candidate.skills.map((s) => `- ${s}`).join("\n"),
    ``,
    `Next Steps:`,
    `1. Final human approval of compensation and start date by the hiring manager.`,
    `2. Automated provisioning of corporate accounts and workstation assignment.`,
    `3. Contract signature prior to the start date.`,
    ``,
    `Authorized for issuance: ${policy.companyName} Operations`,
  ].join("\n");
}

export function buildTerminationNoticeText(params: {
  employee: Employee;
  reason: TerminationReason;
  liquidation: LiquidationResult;
  notes: string;
  policy: CompanyPolicy;
  locale: Locale;
}): string {
  const { employee, reason, liquidation, notes, policy, locale } = params;
  const reasonLabelEn =
    reason === "resignation"
      ? "Employee Resignation"
      : reason === "mutual_agreement"
        ? "Mutual Agreement"
        : "Contract Completion";
  const reasonLabelRo =
    reason === "resignation"
      ? "Demisie la inițiativa angajatului"
      : reason === "mutual_agreement"
        ? "Acordul părților"
        : "Expirarea termenului contractual";

  if (locale === "ro") {
    return [
      `${policy.companyName.toUpperCase()} | NOTĂ DE ÎNCETARE ȘI LICHIDARE`,
      `Angajat: ${employee.fullName} (${employee.email})`,
      `Funcție / Departament: ${employee.role} | ${employee.department}`,
      `Motiv încetare: ${reasonLabelRo}`,
      `Ultima zi de lucru: ${liquidation.lastWorkingDay}`,
      ``,
      `Calcul lichidare financiară:`,
      `- Salariu lunar de bază: ${liquidation.monthlySalaryEur.toFixed(2)} EUR`,
      `- Tarif zilnic (salariu / ${policy.dailyDivisor}): ${liquidation.dailyRateEur.toFixed(2)} EUR`,
      `- Concediu acumulat (an curent, pro-rata): ${liquidation.accruedDaysYtd.toFixed(2)} zile`,
      `- Zile concediu nefolosite compensate: ${liquidation.unusedLeaveDays.toFixed(2)} zile -> ${liquidation.unusedLeavePayoutEur.toFixed(2)} EUR`,
      `- Salariu pro-rata ultima lună (${liquidation.workedDaysInFinalMonth}/${liquidation.finalMonthTotalWorkingDays} zile lucrătoare): ${liquidation.finalMonthSalaryEur.toFixed(2)} EUR`,
      `- Total de plată la lichidare: ${liquidation.totalSettlementEur.toFixed(2)} EUR`,
      ``,
      `Echipamente și accese pentru predare / revocare:`,
      ...employee.hardware.map((h) => `- ${h.name} (${h.serialNumber})`),
      `- Sisteme IT (revocare automată la 18:00): ${employee.tools.join(", ")}`,
      notes.trim() ? `\nNotițe predare: ${notes.trim()}` : "",
    ]
      .filter(Boolean)
      .join("\n");
  }

  return [
    `${policy.companyName.toUpperCase()} | EXIT & LIQUIDATION SUMMARY`,
    `Employee: ${employee.fullName} (${employee.email})`,
    `Role / Department: ${employee.role} | ${employee.department}`,
    `Termination Reason: ${reasonLabelEn}`,
    `Last Working Day: ${liquidation.lastWorkingDay}`,
    ``,
    `Final Settlement Breakdown:`,
    `- Base Monthly Salary: ${liquidation.monthlySalaryEur.toFixed(2)} EUR`,
    `- Daily Compensation Rate (salary / ${policy.dailyDivisor}): ${liquidation.dailyRateEur.toFixed(2)} EUR`,
    `- Accrued Leave YTD: ${liquidation.accruedDaysYtd.toFixed(2)} days`,
    `- Unused Leave Compensation: ${liquidation.unusedLeaveDays.toFixed(2)} days -> ${liquidation.unusedLeavePayoutEur.toFixed(2)} EUR`,
    `- Final Month Pro-Rata Salary (${liquidation.workedDaysInFinalMonth}/${liquidation.finalMonthTotalWorkingDays} working days): ${liquidation.finalMonthSalaryEur.toFixed(2)} EUR`,
    `- Total Gross Settlement: ${liquidation.totalSettlementEur.toFixed(2)} EUR`,
    ``,
    `Hardware Return & Access Revocation:`,
    ...employee.hardware.map((h) => `- ${h.name} (${h.serialNumber})`),
    `- IT Systems (auto-revoked at 18:00): ${employee.tools.join(", ")}`,
    notes.trim() ? `\nHandover Notes: ${notes.trim()}` : "",
  ]
    .filter(Boolean)
    .join("\n");
}

/**
 * Generates an RFC-5545 valid iCalendar (.ics) event for an approved leave request.
 */
export function buildLeaveIcsContent(request: LeaveRequest, companyName: string): string {
  const dtStart = request.startDate.replace(/-/g, "");
  // DTEND in VALUE=DATE iCalendar is exclusive (day after endDate)
  const exclusiveEnd = addDaysIso(request.endDate, 1).replace(/-/g, "");
  const stamp = new Date().toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";

  const escapeIcs = (value: string) =>
    value.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");

  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    `PRODID:-//${escapeIcs(companyName)}//HR Autopilot//EN`,
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${request.id}@hr-autopilot.local`,
    `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${dtStart}`,
    `DTEND;VALUE=DATE:${exclusiveEnd}`,
    `SUMMARY:${escapeIcs(`${request.employeeName} - Out of Office (${request.leaveType})`)}`,
    `DESCRIPTION:${escapeIcs(`Department: ${request.department}\\nBusiness days: ${request.businessDays}\\nReason: ${request.reason}\\nStatus: ${request.status}`)}`,
    "TRANSP:OPAQUE",
    "STATUS:CONFIRMED",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
}
