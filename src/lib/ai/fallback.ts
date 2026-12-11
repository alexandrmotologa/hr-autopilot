import {
  ContractType,
  Department,
  LeaveType,
  ParsedCandidate,
  ParsedLeaveInput,
} from "../storage/types";
import { addBusinessDays, addDaysIso, formatIsoDate } from "../domain/calendar";

const MONTH_MAP: Record<string, number> = {
  jan: 1,
  january: 1,
  ian: 1,
  ianuarie: 1,
  feb: 2,
  february: 2,
  februarie: 2,
  mar: 3,
  march: 3,
  martie: 3,
  apr: 4,
  april: 4,
  aprilie: 4,
  may: 5,
  mai: 5,
  jun: 6,
  june: 6,
  iun: 6,
  iunie: 6,
  jul: 7,
  july: 7,
  iul: 7,
  iulie: 7,
  aug: 8,
  august: 8,
  sep: 9,
  sept: 9,
  september: 9,
  septembrie: 9,
  oct: 10,
  october: 10,
  octombrie: 10,
  nov: 11,
  november: 11,
  noiembrie: 11,
  dec: 12,
  december: 12,
  decembrie: 12,
};

const KNOWN_SKILLS = [
  "TypeScript",
  "JavaScript",
  "Next.js",
  "React",
  "Node.js",
  "PostgreSQL",
  "Docker",
  "Kubernetes",
  "Go",
  "Python",
  "AWS",
  "Tailwind CSS",
  "Google Ads",
  "Meta Ads",
  "HubSpot",
  "GA4",
  "Conversion Analytics",
  "Paid Acquisition",
  "Manual QA",
  "API Testing",
  "Playwright",
  "Postman",
  "Intercom",
  "Notion",
  "Jira",
  "Figma",
  "SQL",
  "Payroll",
];

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function toCorporateEmail(fullName: string): string {
  const clean = fullName
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z\s]/g, "")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .join(".");
  return `${clean || "candidate"}@nordicsoft.md`;
}

function inferDepartment(text: string): Department {
  const lower = text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  if (
    lower.includes("sales") ||
    lower.includes("vanzar") ||
    lower.includes("marketing") ||
    lower.includes("growth") ||
    lower.includes("crester") ||
    lower.includes("hubspot") ||
    lower.includes("bdr") ||
    lower.includes("account executive")
  ) {
    return "Sales & Growth";
  }
  if (
    lower.includes("operations") ||
    lower.includes("operatiun") ||
    lower.includes("finance") ||
    lower.includes("finant") ||
    lower.includes("contabil") ||
    lower.includes("support") ||
    lower.includes("suport") ||
    lower.includes("intercom") ||
    lower.includes("hr ") ||
    lower.includes("resurse umane") ||
    lower.includes("payroll") ||
    lower.includes("salariz")
  ) {
    return "Operations & Finance";
  }
  return "Engineering";
}

function parseDateToken(raw: string, defaultYear = 2026): string | null {
  const isoMatch = raw.match(/(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) {
    return `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`;
  }

  // e.g. "Sept 1" or "Aug 25"
  const monthFirst = raw.match(/([a-zA-ZăâîșțĂÂÎȘȚ]+)\s+(\d{1,2})/i);
  if (monthFirst) {
    const m = MONTH_MAP[monthFirst[1].toLowerCase()];
    const d = Number(monthFirst[2]);
    if (m && d >= 1 && d <= 31) {
      return `${defaultYear}-${pad2(m)}-${pad2(d)}`;
    }
  }

  // e.g. "1 septembrie" or "25 august"
  const dayFirst = raw.match(/(\d{1,2})\s+([a-zA-ZăâîșțĂÂÎȘȚ]+)/i);
  if (dayFirst) {
    const d = Number(dayFirst[1]);
    const m = MONTH_MAP[dayFirst[2].toLowerCase()];
    if (m && d >= 1 && d <= 31) {
      return `${defaultYear}-${pad2(m)}-${pad2(d)}`;
    }
  }

  return null;
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function hasSkillToken(rawText: string, skill: string): boolean {
  const pattern = new RegExp(`(^|[^a-z0-9])${escapeRegex(skill.toLowerCase())}([^a-z0-9]|$)`);
  return pattern.test(rawText.toLowerCase());
}

export function parseCandidateFallback(rawText: string): ParsedCandidate {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  // 1. Name extraction
  let fullName = "New Candidate";
  const nameLine = lines.find((l) =>
    /^(candidate|candidat|name|nume complet|nume|recruiter note|notă)\s*:/i.test(l)
  );
  if (nameLine) {
    fullName = nameLine
      .replace(/^(candidate|candidat|name|nume complet|nume|recruiter note|notă)\s*:/i, "")
      .trim();
  } else if (lines[0]) {
    fullName = lines[0]
      .replace(/\s*[-|]\s*LinkedIn.*$/i, "")
      .replace(/^(cv|resume)\s*[-:]\s*/i, "")
      .trim();
  }
  if (fullName.split(/\s+/).length > 4) {
    fullName = fullName.split(/\s+/).slice(0, 2).join(" ");
  }
  fullName = fullName.replace(/[,;:\-.]+$/, "").trim() || "New Candidate";

  // 2. Role extraction
  const roleLine = lines.find((l) =>
    /^(target role|role|position|post|funcție|functie|rol)\s*:/i.test(l)
  );
  let role = roleLine
    ? roleLine
        .replace(/^(target role|role|position|post|funcție|functie|rol)\s*:/i, "")
        .trim()
    : "";
  if (!role) {
    if (/marketing/i.test(rawText)) role = "Performance Marketing Specialist";
    else if (/sales|vânzări|vanzari/i.test(rawText)) role = "Account Executive / Sales Specialist";
    else if (/support|suport/i.test(rawText)) role = "Junior Support & QA Specialist";
    else if (/qa|test/i.test(rawText)) role = "QA Automation Engineer";
    else if (/devops|sre|kubernetes/i.test(rawText)) role = "DevOps & Infrastructure Engineer";
    else if (/finance|finanțe|finante|contabil/i.test(rawText)) role = "Finance & Operations Specialist";
    else role = "Full-Stack TypeScript Developer";
  }

  // 3. Department extraction
  const deptLine = lines.find((l) => /^(department|team|departament|echipă|echipa)\s*:/i.test(l));
  const department = deptLine
    ? inferDepartment(deptLine)
    : inferDepartment(`${role} ${rawText}`);

  // 4. Salary extraction
  let monthlySalaryEur =
    department === "Engineering" ? 2700 : department === "Sales & Growth" ? 1900 : 1400;
  const salaryMatch =
    rawText.match(/(\d[\d\s,.]{2,7})\s*(eur|€|euro)/i) ??
    rawText.match(/(?:salariu|salary|remunerare)[^\d]{0,18}(\d[\d\s,.]{2,7})/i);
  if (salaryMatch) {
    const parsedNum = Number(salaryMatch[1].replace(/[\s,.]/g, ""));
    if (Number.isFinite(parsedNum) && parsedNum >= 500 && parsedNum <= 25000) {
      monthlySalaryEur = parsedNum;
    }
  }

  // 5. Start Date extraction
  const startLine = lines.find((l) =>
    /(start date|available start|earliest start|data de început|data începerii|inceput|disponibil|angajare)/i.test(
      l
    )
  );
  const startDate =
    (startLine && parseDateToken(startLine)) ||
    parseDateToken(rawText) ||
    "2026-09-01";

  // 6. Contract type (give explicit Full-Time / CIM precedence over incidental B2B domain mentions)
  const hasExplicitFullTime =
    /\b(full[\s-]?time|cim|permanent employee|angajat)\b|norm[ăa]\s+[îi]ntreag[ăa]|contract\s+individual/i.test(
      rawText
    );
  const contractType: ContractType =
    !hasExplicitFullTime && /\b(b2b|contractor|pfa|srl)\b/i.test(rawText)
      ? "B2B Contractor"
      : "Full-Time CIM";

  // 7. Email (convert personal contact to corporate suggestion or keep corporate)
  const email = toCorporateEmail(fullName);

  // 8. Skills
  const skillSet = new Set<string>();
  const skillsLine = lines.find((l) =>
    /^(skills|core skills|competențe|competente|abilități|abilitati|tehnologii)\s*:/i.test(l)
  );
  if (skillsLine) {
    const rawItems = skillsLine
      .replace(/^(skills|core skills|competențe|competente|abilități|abilitati|tehnologii)\s*:/i, "")
      .split(/[,;/]+/)
      .map((s) => s.trim())
      .filter((s) => s.length >= 2 && s.length <= 36);
    for (const item of rawItems) skillSet.add(item);
  }
  for (const known of KNOWN_SKILLS) {
    if (hasSkillToken(rawText, known)) {
      skillSet.add(known);
    }
  }
  if (skillSet.size === 0) {
    skillSet.add(department === "Engineering" ? "TypeScript" : "Operations");
  }
  const skills = Array.from(skillSet).slice(0, 7);

  return {
    fullName,
    email,
    role,
    department,
    monthlySalaryEur,
    startDate,
    contractType,
    skills,
    summaryEn: `${fullName} matched for ${role} (${department}) at ${monthlySalaryEur} EUR/month starting ${startDate}.`,
    summaryRo: `${fullName} propus pentru rolul ${role} (${department}) cu salariu ${monthlySalaryEur} EUR/lună din ${startDate}.`,
  };
}

const WEEKDAY_MAP: Record<string, number> = {
  monday: 1,
  luni: 1,
  tuesday: 2,
  marti: 2,
  wednesday: 3,
  miercuri: 3,
  thursday: 4,
  joi: 4,
  friday: 5,
  vineri: 5,
};

function resolveRelativeLeaveRange(
  normalized: string,
  refIso: string
): { startDate: string; endDate: string } | null {
  const durMatch = normalized.match(/(\d{1,2})\s*(days|day|zile|zi)/);
  const requestedDays = durMatch ? Math.min(20, Math.max(1, Number(durMatch[1]))) : null;

  const refDate = new Date(`${refIso}T00:00:00Z`);
  const currentDow = refDate.getUTCDay(); // 0=Sun..6=Sat

  if (/\b(next week|saptamana viitoare)\b/.test(normalized)) {
    const daysUntilNextMon = ((8 - currentDow) % 7) || 7;
    const startDate = addDaysIso(refIso, daysUntilNextMon);
    const days = requestedDays ?? 5;
    return { startDate, endDate: addBusinessDays(startDate, days) };
  }

  if (/\b(tomorrow|maine)\b/.test(normalized)) {
    const startDate = addDaysIso(refIso, 1);
    const days = requestedDays ?? 1;
    return { startDate, endDate: addBusinessDays(startDate, days) };
  }

  if (/\b(today|azi|astazi)\b/.test(normalized)) {
    const days = requestedDays ?? 1;
    return { startDate: refIso, endDate: addBusinessDays(refIso, days) };
  }

  for (const [token, targetDow] of Object.entries(WEEKDAY_MAP)) {
    const regex = new RegExp(`\\b(?:next\\s+|viitoare\\s+|de\\s+|on\\s+)?${token}(?:\\s+viitoare)?\\b`);
    if (regex.test(normalized)) {
      let delta = (targetDow - currentDow + 7) % 7;
      if (delta === 0 || /\b(next|viitoare)\b/.test(normalized)) {
        delta = delta === 0 ? 7 : delta;
      }
      const startDate = addDaysIso(refIso, delta);
      const days = requestedDays ?? 1;
      return { startDate, endDate: addBusinessDays(startDate, days) };
    }
  }

  return null;
}

export function parseLeaveFallback(
  rawText: string,
  referenceDate: Date = new Date()
): ParsedLeaveInput {
  const text = rawText.trim();
  const normalized = text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

  let leaveType: LeaveType = "annual";
  if (/\b(sick|medical|doctor|boala|medicala)\b/.test(normalized)) {
    leaveType = "medical";
  } else if (/\b(unpaid|fara plata)\b/.test(normalized)) {
    leaveType = "unpaid";
  } else if (/\b(parental|matern|patern)\b/.test(normalized)) {
    leaveType = "parental";
  }

  let startDate = "2026-08-10";
  let endDate = "2026-08-14";
  const yearMatch = text.match(/\b(202\d)\b/);
  const explicitYear = yearMatch ? Number(yearMatch[1]) : 2026;

  // Pattern 1: ISO range `2026-08-10 ... 2026-08-14`
  const isoMatches = text.match(/\d{4}-\d{2}-\d{2}/g);
  if (isoMatches && isoMatches.length >= 2) {
    startDate = isoMatches[0];
    endDate = isoMatches[1];
  } else {
    // Pattern 2: `Aug 10 - Aug 14` or `Sept 21 - Sept 23`
    const enTwoMonth = text.match(
      /([a-zA-Z]+)\s+(\d{1,2})\s*(?:-|to|–|—)\s*([a-zA-Z]+)\s+(\d{1,2})/i
    );
    // Pattern 3: `Aug 10-14` or `Sept 21-23`
    const enSameMonth = text.match(/([a-zA-Z]+)\s+(\d{1,2})\s*(?:-|to|–|—)\s*(\d{1,2})/i);
    // Pattern 4: `10-14 august` or `21 - 23 septembrie`
    const roSameMonth = normalized.match(
      /(\d{1,2})\s*(?:-|pana la|la|–|—)\s*(\d{1,2})\s+([a-z]+)/i
    );
    // Pattern 5: `10 august - 14 august`
    const roTwoMonth = normalized.match(
      /(\d{1,2})\s+([a-z]+)\s*(?:-|pana la|la|–|—)\s*(\d{1,2})\s+([a-z]+)/i
    );

    if (enTwoMonth && MONTH_MAP[enTwoMonth[1].toLowerCase()] && MONTH_MAP[enTwoMonth[3].toLowerCase()]) {
      const m1 = MONTH_MAP[enTwoMonth[1].toLowerCase()];
      const d1 = Number(enTwoMonth[2]);
      const m2 = MONTH_MAP[enTwoMonth[3].toLowerCase()];
      const d2 = Number(enTwoMonth[4]);
      startDate = `${explicitYear}-${pad2(m1)}-${pad2(d1)}`;
      endDate = `${explicitYear}-${pad2(m2)}-${pad2(d2)}`;
    } else if (enSameMonth && MONTH_MAP[enSameMonth[1].toLowerCase()]) {
      const m = MONTH_MAP[enSameMonth[1].toLowerCase()];
      const d1 = Number(enSameMonth[2]);
      const d2 = Number(enSameMonth[3]);
      startDate = `${explicitYear}-${pad2(m)}-${pad2(d1)}`;
      endDate = `${explicitYear}-${pad2(m)}-${pad2(d2)}`;
    } else if (roTwoMonth && MONTH_MAP[roTwoMonth[2]] && MONTH_MAP[roTwoMonth[4]]) {
      const d1 = Number(roTwoMonth[1]);
      const m1 = MONTH_MAP[roTwoMonth[2]];
      const d2 = Number(roTwoMonth[3]);
      const m2 = MONTH_MAP[roTwoMonth[4]];
      startDate = `${explicitYear}-${pad2(m1)}-${pad2(d1)}`;
      endDate = `${explicitYear}-${pad2(m2)}-${pad2(d2)}`;
    } else if (roSameMonth && MONTH_MAP[roSameMonth[3]]) {
      const d1 = Number(roSameMonth[1]);
      const d2 = Number(roSameMonth[2]);
      const m = MONTH_MAP[roSameMonth[3]];
      startDate = `${explicitYear}-${pad2(m)}-${pad2(d1)}`;
      endDate = `${explicitYear}-${pad2(m)}-${pad2(d2)}`;
    } else {
      // Single date + optional N days, else relative weekday / next week / tomorrow
      const single = parseDateToken(normalized, explicitYear);
      if (single) {
        startDate = single;
        const durMatch = normalized.match(/(\d{1,2})\s*(days|day|zile|zi)/);
        const days = durMatch ? Math.min(20, Math.max(1, Number(durMatch[1]))) : 1;
        endDate = addBusinessDays(startDate, days);
      } else {
        const refIso = formatIsoDate(
          new Date(
            Date.UTC(
              referenceDate.getUTCFullYear(),
              referenceDate.getUTCMonth(),
              referenceDate.getUTCDate()
            )
          )
        );
        const relative = resolveRelativeLeaveRange(normalized, refIso);
        if (relative) {
          startDate = relative.startDate;
          endDate = relative.endDate;
        }
      }
    }
  }

  if (endDate < startDate) {
    const tmp = startDate;
    startDate = endDate;
    endDate = tmp;
  }

  let reason = text
    .replace(/^\/(leave|concediu)\s*/i, "")
    .trim();
  if (reason.length < 3) {
    reason = "Annual leave request";
  }

  return {
    startDate,
    endDate,
    leaveType,
    reason,
  };
}
