import { describe, expect, it } from "vitest";
import {
  addBusinessDays,
  countBusinessDays,
  getPublicHoliday,
  listWorkingDaysInMonth,
} from "@/lib/domain/calendar";

describe("calendar domain calculations", () => {
  it("counts 5 business days for Aug 10 - Aug 14, 2026 (Mon-Fri)", () => {
    const res = countBusinessDays("2026-08-10", "2026-08-14");
    expect(res.businessDays).toBe(5);
    expect(res.weekendDays).toBe(0);
    expect(res.excludedHolidays).toHaveLength(0);
  });

  it("excludes weekends and Moldova public holidays (Aug 27 & Aug 31)", () => {
    const res = countBusinessDays("2026-08-24", "2026-09-01");
    // Aug 24 (Mon), 25 (Tue), 26 (Wed), 27 (Holiday), 28 (Fri), 29-30 (Wknd), 31 (Holiday), Sep 1 (Tue)
    expect(res.businessDays).toBe(5);
    expect(res.weekendDays).toBe(2);
    expect(res.excludedHolidays.map((h) => h.date)).toEqual(["2026-08-27", "2026-08-31"]);
  });

  it("identifies Moldova public holidays accurately", () => {
    expect(getPublicHoliday("2026-08-27")?.nameEn).toBe("Independence Day");
    expect(getPublicHoliday("2026-08-31")?.nameEn).toBe("Limba Noastră");
    expect(getPublicHoliday("2026-08-12")).toBeNull();
  });

  it("computes working days in August 2026 excluding weekends and Aug 27/31", () => {
    const days = listWorkingDaysInMonth(2026, 8);
    // Aug 2026 has 31 days: 10 weekend days (5 Sat, 5 Sun) + 2 holidays (Aug 27, Aug 31) = 19 working days
    expect(days).toHaveLength(19);
  });

  it("adds business days skipping weekends and holidays", () => {
    expect(addBusinessDays("2026-08-26", 3)).toBe("2026-09-01");
  });
});
