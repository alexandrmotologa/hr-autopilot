import { describe, expect, it } from "vitest";
import { createSeedState } from "@/lib/data/seed";
import { calculateLiquidation } from "@/lib/domain/liquidation";

describe("offboarding liquidation calculations", () => {
  it("computes pro-rata unused leave payout and final salary for Cristina Bivol", () => {
    const state = createSeedState();
    const cristina = state.employees.find((e) => e.id === "emp-6")!;
    const result = calculateLiquidation(cristina, "2026-08-14", state.policy);

    expect(result.monthlySalaryEur).toBe(1900);
    expect(result.dailyRateEur).toBe(87.36); // 1900 / 21.75
    expect(result.accruedDaysYtd).toBeGreaterThan(12);
    expect(result.unusedLeaveDays).toBeGreaterThan(0);
    expect(result.workedDaysInFinalMonth).toBe(10); // Aug 3-7 (5) + Aug 10-14 (5)
    expect(result.finalMonthTotalWorkingDays).toBe(19);
    expect(result.totalSettlementEur).toBeCloseTo(
      result.unusedLeavePayoutEur + result.finalMonthSalaryEur,
      2
    );
  });
});
