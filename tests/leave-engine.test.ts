import { describe, expect, it } from "vitest";
import { createSeedState } from "@/lib/data/seed";
import { evaluateLeaveRequest } from "@/lib/domain/leave-engine";

describe("leave overlap & eligibility engine", () => {
  it("flags Engineering overlap when Vladislav requests Aug 10-14, 2026", () => {
    const state = createSeedState();
    const vladislav = state.employees.find((e) => e.id === "emp-3")!;
    const result = evaluateLeaveRequest({
      employee: vladislav,
      startDate: "2026-08-10",
      endDate: "2026-08-14",
      leaveType: "annual",
      employees: state.employees,
      leaveRequests: state.leaveRequests,
      policy: state.policy,
    });

    expect(result.businessDays).toBe(5);
    expect(result.overlapCount).toBe(2);
    expect(result.overlappingEmployeeNames).toEqual(
      expect.arrayContaining(["Radu Cebotari", "Elena Moraru"])
    );
    // 3 out of 5 Engineering members absent => 40% coverage (< 70% threshold)
    expect(result.coveragePercent).toBe(40);
    expect(result.verdict).toBe("NEEDS_MANAGER_REVIEW");
    expect(result.suggestedDates.length).toBeGreaterThan(0);
    expect(result.suggestedDates[0].coveragePercent).toBeGreaterThanOrEqual(70);
  });

  it("marks Vladislav Sept 21-23 as AUTO_ELIGIBLE with 80% Engineering coverage", () => {
    const state = createSeedState();
    const vladislav = state.employees.find((e) => e.id === "emp-3")!;
    const result = evaluateLeaveRequest({
      employee: vladislav,
      startDate: "2026-09-21",
      endDate: "2026-09-23",
      leaveType: "annual",
      employees: state.employees,
      leaveRequests: state.leaveRequests,
      policy: state.policy,
    });

    expect(result.businessDays).toBe(3);
    expect(result.overlapCount).toBe(0);
    expect(result.coveragePercent).toBe(80);
    expect(result.verdict).toBe("AUTO_ELIGIBLE");
    expect(result.balanceAfter).toBe(15);
  });

  it("returns INSUFFICIENT_BALANCE when requesting more days than available", () => {
    const state = createSeedState();
    const alina = state.employees.find((e) => e.id === "emp-5")!; // 9 days remaining
    const result = evaluateLeaveRequest({
      employee: alina,
      startDate: "2026-09-07",
      endDate: "2026-09-25", // 15 business days
      leaveType: "annual",
      employees: state.employees,
      leaveRequests: state.leaveRequests,
      policy: state.policy,
    });

    expect(result.hasSufficientBalance).toBe(false);
    expect(result.verdict).toBe("INSUFFICIENT_BALANCE");
  });
});
