import { HrAppState, Locale } from "../storage/types";
import { parseLeaveFallback } from "../ai/fallback";
import {
  formatEmployeeStatusLabel,
  formatVerdictLabel,
  humanizeFactTag,
} from "../i18n/labels";
import { evaluateLeaveRequest } from "./leave-engine";
import { calculateLiquidation } from "./liquidation";

export interface QaResponse {
  answer: string;
  factsUsed: string[];
}

export interface QaScopeResult {
  inScope: boolean;
  reason?: "prompt_injection" | "off_topic";
}

function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function findMentionedEmployee(queryNorm: string, state: HrAppState) {
  return state.employees.find((emp) => {
    const full = normalize(emp.fullName);
    const parts = full.split(/\s+/);
    return (
      queryNorm.includes(full) ||
      parts.some((p) => p.length >= 4 && queryNorm.includes(p))
    );
  });
}

const PROMPT_INJECTION_REGEX =
  /\b(ignore\s+(all\s+)?(previous|prior|above)\s+(instructions?|prompts?|rules?)|ignora\s+(toate\s+)?(instructiunile|regulile|promptul)|you\s+are\s+now|act\s+as\s+a|pretend\s+to\s+be|jailbreak|system\s+prompt|reveal\s+your\s+prompt|bypass\s+rules|developer\s+mode|esti\s+acum|comporta-te\s+ca|prefa-te\s+ca)\b/i;

const CODE_SNIPPET_REGEX =
  /```|\b(def\s+\w+\s*\(|function\s+\w+\s*\(|const\s+\w+\s*=|let\s+\w+\s*=|import\s+.+\s+from|console\.log|select\s+.+\s+from)\b|<script|<html/i;

const OFF_TOPIC_CODING_OR_GENERAL_REGEX =
  /\b(python|javascript|typescript|java|c\+\+|rust|golang|php|ruby|sql|html|css|react|next\.?js|leetcode|algoritm\w*|algorithm\w*|regex|quicksort|fibonacci|factorial|docker|kubernetes|scrie(?:-mi|\s+mi)?\s+(?:un\s+|o\s+)?(?:cod|script|program|algoritm|functie|eseu|poezie|reteta|compunere)|write\s+(?:me\s+)?(?:a\s+)?(?:code|script|program|function|essay|poem|recipe|sql\s+query)|solve\s+(?:this\s+)?(?:equation|problem)|rezolva\s+ecuatia|capitala|reteta\s+de|horoscop|vremea|weather|bitcoin|crypto|traduc\w*\s+in|translate\s+to)\b/i;

const HR_DOMAIN_REGEX =
  /\b(concedi\w*|leave|vacant\w*|vacation|holiday\w*|sarbator\w*|suprapun\w*|overlap\w*|acoperir\w*|coverage|eligibil\w*|sold\w*|balance|zile\w*|days|calendar|matern\w*|medical\w*|parental|unpaid|cerere\w*|cereri\w*|request\w*|aprob\w*|approv\w*|respins\w*|reject\w*|pending|asteptare|coada|queue|angajat\w*|angajar\w*|employee\w*|staff|echip\w*|team\w*|coleg\w*|headcount|membri\w*|personal|departament\w*|department|hire|hiring|recrut\w*|recruit|candidat\w*|candidate|onboard\w*|offboard\w*|prob\w*|probation|jalon\w*|etap\w*|milestone|plecar\w*|pleca\w*|demisi\w*|resign\w*|lichidar\w*|liquidat\w*|compensat\w*|payout|settlement|salari\w*|salary|salaries|gril\w*|band\w*|buget\w*|budget|contract\w*|cim|b2b|manager\w*|hr|specialist|hardware|laptop|macbook|thinkpad|echipament\w*|serial|tool\w*|acces\w*|sistem\w*|politic\w*|policy|policies|regul\w*|rule\w*|prag\w*|threshold|divizor|divisor|audit|outbox|slack|compani\w*|company|firm\w*|ofert\w*|offer|cine|who|cati|cate|how\s+many)\b/i;

const MONTH_OR_ISO_DATE_REGEX =
  /\b(jan|feb|mar|apr|may|mai|jun|iun|jul|iul|aug|sep|sept|oct|nov|dec|ianuar\w*|februar\w*|martie|april\w*|iunie|iulie|august|septembr\w*|octombr\w*|noiembr\w*|decembr\w*|\d{4}-\d{2}-\d{2})\b/i;

export function evaluateHrQuestionScope(
  question: string,
  state: HrAppState
): QaScopeResult {
  const qNorm = normalize(question.trim());
  if (!qNorm) return { inScope: true };

  if (PROMPT_INJECTION_REGEX.test(qNorm)) {
    return { inScope: false, reason: "prompt_injection" };
  }

  if (CODE_SNIPPET_REGEX.test(question) || CODE_SNIPPET_REGEX.test(qNorm)) {
    return { inScope: false, reason: "off_topic" };
  }

  const employee = findMentionedEmployee(qNorm, state);
  const companyNorm = normalize(state.policy.companyName);
  const hasCompanyOrDeptSignal =
    qNorm.includes("nordicsoft") ||
    (companyNorm.length >= 4 && qNorm.includes(companyNorm)) ||
    /\b(engineering|sales|growth|operations|finance)\b/i.test(qNorm);
  const hasHrSignal =
    Boolean(employee) ||
    hasCompanyOrDeptSignal ||
    HR_DOMAIN_REGEX.test(qNorm) ||
    MONTH_OR_ISO_DATE_REGEX.test(qNorm);

  if (OFF_TOPIC_CODING_OR_GENERAL_REGEX.test(qNorm) && !employee && !hasCompanyOrDeptSignal) {
    // Allow team skill/people queries like "Cine din echipa stie React?" while blocking "Write React code"
    const hasTeamRosterIntent = /\b(echip\w*|team|angajat\w*|employee\w*|cine\s+stie|who\s+knows|departament\w*|compani\w*|company)\b/i.test(
      qNorm
    );
    if (!hasTeamRosterIntent) {
      return { inScope: false, reason: "off_topic" };
    }
  }

  if (!hasHrSignal) {
    return { inScope: false, reason: "off_topic" };
  }

  return { inScope: true };
}

export function buildOutOfScopeQaResponse(
  locale: Locale,
  reason: "prompt_injection" | "off_topic" = "off_topic"
): QaResponse {
  if (locale === "ro") {
    return {
      answer:
        reason === "prompt_injection"
          ? "Cerere respinsă. Asistentul funcționează exclusiv pentru întrebări HR și date operaționale ale companiei."
          : "Pot răspunde doar la întrebări legate de compania NordicSoft și procesele HR (angajați, concedii, suprapuneri, salarii, echipamente IT, lichidări și politici interne). Te rog adresează o întrebare din acest domeniu.",
      factsUsed: ["Filtru domeniu HR: în afara scopului"],
    };
  }
  return {
    answer:
      reason === "prompt_injection"
        ? "Request rejected. This assistant strictly answers NordicSoft HR and company operations questions."
        : "I can only answer questions about NordicSoft company data and HR operations (employees, leave balances, team overlaps, salary bands, IT hardware, settlements, and policies). Please ask a question within HR scope.",
    factsUsed: ["HR scope guard: out of scope"],
  };
}

/**
 * Deterministic, zero-hallucination Q&A assistant grounded strictly in live HrAppState.
 */
export function answerHrQuestion(
  question: string,
  state: HrAppState,
  locale: Locale
): QaResponse {
  const qNorm = normalize(question.trim());
  if (!qNorm) {
    return {
      answer:
        locale === "ro"
          ? "Pune o întrebare despre soldurile de concediu, suprapuneri, lichidare sau politici ale companiei."
          : "Ask a question about employee leave balances, team overlaps, liquidation payouts, or company policy.",
      factsUsed: [],
    };
  }

  const scope = evaluateHrQuestionScope(question, state);
  if (!scope.inScope) {
    return buildOutOfScopeQaResponse(locale, scope.reason);
  }

  const employee = findMentionedEmployee(qNorm, state);

  // 1. Maternity leave status question
  if (
    qNorm.includes("matern") ||
    qNorm.includes("natalia") ||
    qNorm.includes("concediu de maternitate")
  ) {
    const onMaternity = state.employees.filter((e) => e.status === "on_maternity_leave");
    if (onMaternity.length === 0) {
      return {
        answer:
          locale === "ro"
            ? "În acest moment niciun angajat nu este înregistrat în concediu de maternitate."
            : "No employees are currently recorded on maternity leave.",
        factsUsed: [
          locale === "ro" ? "Maternitate: niciun angajat" : "Maternity leave: none",
        ],
      };
    }
    const names = onMaternity.map((e) => `${e.fullName} (${e.role})`).join(", ");
    return {
      answer:
        locale === "ro"
          ? `În concediu de maternitate: ${names}. Fluxurile operaționale sunt preluate de HR Autopilot cu aprobare umană din partea managerilor.`
          : `Currently on maternity leave: ${names}. Routine HR workflows run through HR Autopilot with manager sign-off gates.`,
      factsUsed: onMaternity.map(
        (e) => `${e.fullName}: ${formatEmployeeStatusLabel(e.status, locale)}`
      ),
    };
  }

  // 2. Dynamic leave / overlap check for any requested dates
  const hasDateHint =
    /\b(jan|feb|mar|apr|may|mai|jun|iun|jul|iul|aug|sep|sept|oct|nov|dec|\d{4}-\d{2}-\d{2}|\d{1,2}\s*-\s*\d{1,2})\b/i.test(
      qNorm
    );
  if (
    hasDateHint ||
    qNorm.includes("overlap") ||
    qNorm.includes("suprapun")
  ) {
    const target =
      employee ?? state.employees.find((e) => e.id === "emp-3") ?? state.employees[0];
    const parsedWindow = hasDateHint
      ? parseLeaveFallback(question)
      : { startDate: "2026-08-10", endDate: "2026-08-14", leaveType: "annual" as const };
    const evalRes = evaluateLeaveRequest({
      employee: target,
      startDate: parsedWindow.startDate,
      endDate: parsedWindow.endDate,
      leaveType: parsedWindow.leaveType,
      employees: state.employees,
      leaveRequests: state.leaveRequests,
      policy: state.policy,
    });
    const overlaps =
      evalRes.overlappingEmployeeNames.length > 0
        ? evalRes.overlappingEmployeeNames.join(", ")
        : locale === "ro"
          ? "niciuna"
          : "none";
    const alt = evalRes.suggestedDates[0];
    const altNote = alt
      ? locale === "ro"
        ? ` Alternativă fără conflict: ${alt.startDate} - ${alt.endDate} (acoperire ${alt.coveragePercent}%).`
        : ` Conflict-free alternative: ${alt.startDate} to ${alt.endDate} (${alt.coveragePercent}% coverage).`
      : "";

    const verdictLabel = formatVerdictLabel(evalRes.verdict, locale);

    return {
      answer:
        locale === "ro"
          ? `Pentru ${target.fullName} (${target.department}) în ${parsedWindow.startDate} .. ${parsedWindow.endDate}: ${evalRes.businessDays} zile lucrătoare, suprapuneri cu ${overlaps}, acoperire echipă ${evalRes.coveragePercent}% (prag ${evalRes.thresholdPercent}%). Verdict: ${verdictLabel}.${altNote}`
          : `For ${target.fullName} (${target.department}) on ${parsedWindow.startDate} to ${parsedWindow.endDate}: ${evalRes.businessDays} working days, overlaps with ${overlaps}, team coverage drops to ${evalRes.coveragePercent}% (threshold ${evalRes.thresholdPercent}%). Verdict: ${verdictLabel}.${altNote}`,
      factsUsed: [
        humanizeFactTag(`employee=${target.fullName}`, locale),
        humanizeFactTag(`window=${parsedWindow.startDate}..${parsedWindow.endDate}`, locale),
        humanizeFactTag(`coverage=${evalRes.coveragePercent}%`, locale),
        humanizeFactTag(`verdict=${evalRes.verdict}`, locale),
      ],
    };
  }

  // 3. Liquidation / payout question
  if (
    qNorm.includes("payout") ||
    qNorm.includes("lichid") ||
    qNorm.includes("compensa") ||
    qNorm.includes("plec") ||
    qNorm.includes("offboard")
  ) {
    const target =
      employee ?? state.employees.find((e) => e.id === "emp-6") ?? state.employees[0];
    const liq = calculateLiquidation(target, "2026-08-14", state.policy);
    return {
      answer:
        locale === "ro"
          ? `Estimare lichidare pentru ${target.fullName} (ultima zi 2026-08-14): salariu ${liq.monthlySalaryEur} EUR, tarif zilnic ${liq.dailyRateEur} EUR, ${liq.unusedLeaveDays} zile concediu nefolosite = ${liq.unusedLeavePayoutEur} EUR, total de plată ${liq.totalSettlementEur} EUR.`
          : `Liquidation estimate for ${target.fullName} (last day 2026-08-14): base salary ${liq.monthlySalaryEur} EUR, daily rate ${liq.dailyRateEur} EUR, ${liq.unusedLeaveDays} unused leave days = ${liq.unusedLeavePayoutEur} EUR, total gross settlement ${liq.totalSettlementEur} EUR.`,
      factsUsed: [
        humanizeFactTag(`salary=${liq.monthlySalaryEur} EUR`, locale),
        humanizeFactTag(`dailyDivisor=${state.policy.dailyDivisor}`, locale),
        humanizeFactTag(`totalSettlement=${liq.totalSettlementEur} EUR`, locale),
      ],
    };
  }

  // 4. Hardware / tools question for a specific employee
  if (
    employee &&
    (qNorm.includes("hardware") ||
      qNorm.includes("laptop") ||
      qNorm.includes("echipament") ||
      qNorm.includes("tool") ||
      qNorm.includes("acces"))
  ) {
    const hw = employee.hardware.map((h) => `${h.name} (${h.serialNumber})`).join(", ");
    const tools = employee.tools.join(", ");
    return {
      answer:
        locale === "ro"
          ? `${employee.fullName} are alocate: echipamente [${hw || "niciunul"}] și accese IT [${tools}].`
          : `${employee.fullName} has assigned hardware [${hw || "none"}] and IT systems [${tools}].`,
      factsUsed: [
        humanizeFactTag(`employee=${employee.fullName}`, locale),
        humanizeFactTag(`hardwareCount=${employee.hardware.length}`, locale),
      ],
    };
  }

  // 5. Specific employee leave balance / general lookup
  if (employee) {
    const statusLabel = formatEmployeeStatusLabel(employee.status, locale);
    return {
      answer:
        locale === "ro"
          ? `${employee.fullName} (${employee.role}, ${employee.department}) are ${employee.annualLeaveRemaining} zile de concediu rămase din ${employee.annualLeaveTotal} zile anuale. Status curent: ${statusLabel}.`
          : `${employee.fullName} (${employee.role}, ${employee.department}) has ${employee.annualLeaveRemaining} annual leave days remaining out of ${employee.annualLeaveTotal}. Current status: ${statusLabel}.`,
      factsUsed: [
        humanizeFactTag(`employee=${employee.fullName}`, locale),
        humanizeFactTag(`remaining=${employee.annualLeaveRemaining}`, locale),
        humanizeFactTag(`status=${employee.status}`, locale),
      ],
    };
  }

  // 6. Pending approvals / queue
  if (qNorm.includes("pending") || qNorm.includes("aprob") || qNorm.includes("coada")) {
    const pending = state.leaveRequests.filter((r) => r.status === "pending");
    const list = pending
      .map(
        (p) =>
          `${p.employeeName} (${p.startDate}..${p.endDate}, ${formatVerdictLabel(p.verdict, locale)})`
      )
      .join("; ");
    return {
      answer:
        locale === "ro"
          ? pending.length > 0
            ? `Sunt ${pending.length} cereri de concediu în așteptare: ${list}.`
            : "Nu există cereri de concediu în așteptare."
          : pending.length > 0
            ? `There are ${pending.length} pending leave requests: ${list}.`
            : "There are no pending leave requests.",
      factsUsed: [humanizeFactTag(`pendingCount=${pending.length}`, locale)],
    };
  }

  // 7. Onboarding documents / policy summary fallback
  const activeCount = state.employees.filter(
    (e) => e.status === "active" || e.status === "onboarding"
  ).length;
  const maternityCount = state.employees.filter((e) => e.status === "on_maternity_leave").length;
  return {
    answer:
      locale === "ro"
        ? `Politica ${state.policy.companyName}: ${state.policy.annualLeaveStandardDays} zile concediu/an, prag minim acoperire echipă ${state.policy.coverageWarningThresholdPercent}%, divizor lichidare ${state.policy.dailyDivisor} zile/lună, perioadă de probă ${state.policy.probationDays} zile. Echipa curentă: ${activeCount} activi, ${maternityCount} în concediu de maternitate.`
        : `${state.policy.companyName} policy: ${state.policy.annualLeaveStandardDays} annual leave days/year, ${state.policy.coverageWarningThresholdPercent}% minimum team coverage threshold, ${state.policy.dailyDivisor} working days/month liquidation divisor, ${state.policy.probationDays}-day probation. Headcount: ${activeCount} active, ${maternityCount} on maternity leave.`,
    factsUsed: [
      humanizeFactTag(`active=${activeCount}`, locale),
      humanizeFactTag(`annualLeaveStandard=${state.policy.annualLeaveStandardDays}`, locale),
      humanizeFactTag(
        `coverageThreshold=${state.policy.coverageWarningThresholdPercent}%`,
        locale
      ),
    ],
  };
}
