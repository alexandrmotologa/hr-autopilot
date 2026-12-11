/**
 * Business-day and holiday calendar helpers aligned with the Republic of Moldova
 * public holiday schedule and standard Monday-Friday workweeks.
 */

const FIXED_MD_HOLIDAYS: ReadonlyArray<{ monthDay: string; nameEn: string; nameRo: string }> = [
  { monthDay: "01-01", nameEn: "New Year's Day", nameRo: "Anul Nou" },
  { monthDay: "01-07", nameEn: "Orthodox Christmas", nameRo: "Crăciunul pe stil vechi" },
  { monthDay: "01-08", nameEn: "Orthodox Christmas (Day 2)", nameRo: "A doua zi de Crăciun" },
  { monthDay: "03-08", nameEn: "International Women's Day", nameRo: "Ziua Internațională a Femeii" },
  { monthDay: "05-01", nameEn: "Labour Day", nameRo: "Ziua Muncii" },
  { monthDay: "05-09", nameEn: "Europe / Victory Day", nameRo: "Ziua Europei / Victoriei" },
  { monthDay: "06-01", nameEn: "Children's Day", nameRo: "Ziua Copilului" },
  { monthDay: "08-27", nameEn: "Independence Day", nameRo: "Ziua Independenței" },
  { monthDay: "08-31", nameEn: "Limba Noastră", nameRo: "Sărbătoarea Limba Noastră" },
  { monthDay: "12-25", nameEn: "Christmas Day", nameRo: "Crăciunul pe stil nou" },
];

// Orthodox Easter Monday & Blajini dates for 2025-2027
const MOVABLE_MD_HOLIDAYS: Readonly<Record<string, { nameEn: string; nameRo: string }>> = {
  "2025-04-21": { nameEn: "Orthodox Easter Monday", nameRo: "A doua zi de Paște" },
  "2025-04-28": { nameEn: "Memorial Day (Paștele Blajinilor)", nameRo: "Paștele Blajinilor" },
  "2026-04-13": { nameEn: "Orthodox Easter Monday", nameRo: "A doua zi de Paște" },
  "2026-04-20": { nameEn: "Memorial Day (Paștele Blajinilor)", nameRo: "Paștele Blajinilor" },
  "2027-05-03": { nameEn: "Orthodox Easter Monday", nameRo: "A doua zi de Paște" },
  "2027-05-10": { nameEn: "Memorial Day (Paștele Blajinilor)", nameRo: "Paștele Blajinilor" },
};

export function parseIsoDate(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

export function formatIsoDate(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function addDaysIso(iso: string, days: number): string {
  const dt = parseIsoDate(iso);
  dt.setUTCDate(dt.getUTCDate() + days);
  return formatIsoDate(dt);
}

export function isWeekendIso(iso: string): boolean {
  const day = parseIsoDate(iso).getUTCDay();
  return day === 0 || day === 6;
}

export function getPublicHoliday(
  iso: string
): { date: string; nameEn: string; nameRo: string } | null {
  const movable = MOVABLE_MD_HOLIDAYS[iso];
  if (movable) {
    return { date: iso, ...movable };
  }
  const monthDay = iso.slice(5);
  const fixed = FIXED_MD_HOLIDAYS.find((h) => h.monthDay === monthDay);
  if (fixed) {
    return { date: iso, nameEn: fixed.nameEn, nameRo: fixed.nameRo };
  }
  return null;
}

export function isWorkingDayIso(iso: string): boolean {
  return !isWeekendIso(iso) && getPublicHoliday(iso) === null;
}

export function listDatesInRange(startIso: string, endIso: string): string[] {
  if (startIso > endIso) return [];
  const dates: string[] = [];
  let cursor = startIso;
  while (cursor <= endIso) {
    dates.push(cursor);
    cursor = addDaysIso(cursor, 1);
  }
  return dates;
}

export function countBusinessDays(startIso: string, endIso: string): {
  businessDays: number;
  calendarDays: number;
  excludedHolidays: Array<{ date: string; nameEn: string; nameRo: string }>;
  weekendDays: number;
} {
  const allDates = listDatesInRange(startIso, endIso);
  let businessDays = 0;
  let weekendDays = 0;
  const excludedHolidays: Array<{ date: string; nameEn: string; nameRo: string }> = [];

  for (const iso of allDates) {
    if (isWeekendIso(iso)) {
      weekendDays += 1;
      continue;
    }
    const holiday = getPublicHoliday(iso);
    if (holiday) {
      excludedHolidays.push(holiday);
      continue;
    }
    businessDays += 1;
  }

  return {
    businessDays,
    calendarDays: allDates.length,
    excludedHolidays,
    weekendDays,
  };
}

export function listWorkingDaysInMonth(year: number, month1Based: number): string[] {
  const monthStr = String(month1Based).padStart(2, "0");
  const startIso = `${year}-${monthStr}-01`;
  const lastDay = new Date(Date.UTC(year, month1Based, 0)).getUTCDate();
  const endIso = `${year}-${monthStr}-${String(lastDay).padStart(2, "0")}`;
  return listDatesInRange(startIso, endIso).filter(isWorkingDayIso);
}

export function addBusinessDays(startIso: string, targetBusinessDays: number): string {
  let cursor = startIso;
  let remaining = Math.max(1, targetBusinessDays);
  while (remaining > 0) {
    if (isWorkingDayIso(cursor)) {
      remaining -= 1;
      if (remaining === 0) break;
    }
    cursor = addDaysIso(cursor, 1);
  }
  return cursor;
}
