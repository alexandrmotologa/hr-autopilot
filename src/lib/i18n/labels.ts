import { EmployeeStatus, LeaveVerdict, Locale } from "../storage/types";

export function formatEngineLabel(engine: string, locale: Locale): string {
  switch (engine) {
    case "deterministic-fallback":
      return locale === "ro" ? "Motor deterministic" : "Deterministic engine";
    case "gemini":
      return "Gemini AI";
    case "openai":
      return "OpenAI";
    case "anthropic":
      return "Anthropic Claude";
    default:
      return engine;
  }
}

export function formatVerdictLabel(verdict: LeaveVerdict | string, locale: Locale): string {
  switch (verdict) {
    case "AUTO_ELIGIBLE":
      return locale === "ro" ? "Eligibil automat" : "Auto-eligible";
    case "NEEDS_MANAGER_REVIEW":
      return locale === "ro" ? "Necesită revizuire manager" : "Needs manager review";
    case "INSUFFICIENT_BALANCE":
      return locale === "ro" ? "Sold insuficient" : "Insufficient balance";
    default:
      return verdict;
  }
}

export function formatEmployeeStatusLabel(
  status: EmployeeStatus | string,
  locale: Locale
): string {
  switch (status) {
    case "active":
      return locale === "ro" ? "Activ" : "Active";
    case "onboarding":
      return locale === "ro" ? "În onboarding" : "Onboarding";
    case "on_maternity_leave":
      return locale === "ro" ? "Concediu de maternitate" : "Maternity leave";
    case "offboarded":
      return locale === "ro" ? "Plecat" : "Offboarded";
    default:
      return status;
  }
}

export function formatContractTypeLabel(contract: string, locale: Locale): string {
  if (contract === "Full-Time CIM") {
    return locale === "ro" ? "CIM (Normă întreagă)" : "Full-Time CIM";
  }
  if (contract === "B2B Contractor") {
    return locale === "ro" ? "Contract B2B" : "B2B Contractor";
  }
  return contract;
}

const SEED_REASON_RO: Record<string, string> = {
  "Summer family vacation in Romania": "Vacanță de vară cu familia în România",
  "Short mountain break": "Scurtă pauză la munte",
  "Annual family trip": "Călătorie anuală cu familia",
  "Personal family event": "Eveniment personal în familie",
};

export function formatLeaveReason(reason: string, locale: Locale): string {
  if (locale !== "ro") return reason;
  return SEED_REASON_RO[reason] ?? reason;
}

const FACT_KEY_LABELS: Record<string, { en: string; ro: string }> = {
  employee: { en: "Employee", ro: "Angajat" },
  window: { en: "Window", ro: "Perioadă" },
  coverage: { en: "Coverage", ro: "Acoperire" },
  verdict: { en: "Verdict", ro: "Verdict" },
  salary: { en: "Salary", ro: "Salariu" },
  dailyDivisor: { en: "Daily divisor", ro: "Divizor zilnic" },
  totalSettlement: { en: "Total settlement", ro: "Total lichidare" },
  hardwareCount: { en: "Hardware items", ro: "Echipamente" },
  remaining: { en: "Remaining days", ro: "Zile rămase" },
  status: { en: "Status", ro: "Status" },
  pendingCount: { en: "Pending requests", ro: "Cereri în așteptare" },
  active: { en: "Active headcount", ro: "Angajați activi" },
  annualLeaveStandard: { en: "Standard annual leave", ro: "Concediu anual standard" },
  coverageThreshold: { en: "Coverage threshold", ro: "Prag minim acoperire" },
};

export function humanizeFactTag(fact: string, locale: Locale): string {
  const eqIdx = fact.indexOf("=");
  if (eqIdx > 0) {
    const rawKey = fact.slice(0, eqIdx).trim();
    const rawVal = fact.slice(eqIdx + 1).trim();
    const label = FACT_KEY_LABELS[rawKey]?.[locale] ?? rawKey;
    let formattedVal = rawVal;
    if (rawKey === "verdict") formattedVal = formatVerdictLabel(rawVal, locale);
    if (rawKey === "status") formattedVal = formatEmployeeStatusLabel(rawVal, locale);
    return `${label}: ${formattedVal}`;
  }
  return humanizeEnumTokens(fact, locale);
}

export function humanizeEnumTokens(text: string, locale: Locale): string {
  return text
    .replace(/\bAUTO_ELIGIBLE\b/g, formatVerdictLabel("AUTO_ELIGIBLE", locale))
    .replace(
      /\bNEEDS_MANAGER_REVIEW\b/g,
      formatVerdictLabel("NEEDS_MANAGER_REVIEW", locale)
    )
    .replace(
      /\bINSUFFICIENT_BALANCE\b/g,
      formatVerdictLabel("INSUFFICIENT_BALANCE", locale)
    )
    .replace(
      /\bon_maternity_leave\b/g,
      formatEmployeeStatusLabel("on_maternity_leave", locale)
    );
}
