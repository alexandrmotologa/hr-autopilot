import { CompanyPolicy, Employee, LiquidationResult } from "../storage/types";
import { listWorkingDaysInMonth, parseIsoDate } from "./calendar";

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

function dayOfYearUtc(date: Date): number {
  const start = Date.UTC(date.getUTCFullYear(), 0, 0);
  const current = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
  return Math.floor((current - start) / 86_400_000);
}

function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

/**
 * Computes final liquidation payout aligned with Moldova Labor Code conventions:
 * - Daily leave compensation rate = monthlySalaryEur / 21.75
 * - Accrued leave YTD pro-rated from max(Jan 1 of exit year, startDate) to lastWorkingDay
 * - Unused leave days = max(0, round(accruedDaysYtd - usedDaysYtd))
 * - Final month pro-rata salary = (monthlySalaryEur / workingDaysInFinalMonth) * workedDaysInFinalMonth
 */
export function calculateLiquidation(
  employee: Employee,
  lastWorkingDay: string,
  policy: CompanyPolicy
): LiquidationResult {
  const exitDate = parseIsoDate(lastWorkingDay);
  const exitYear = exitDate.getUTCFullYear();
  const yearStartIso = `${exitYear}-01-01`;
  const effectiveStartIso = employee.startDate > yearStartIso ? employee.startDate : yearStartIso;
  const effectiveStartDate = parseIsoDate(effectiveStartIso);

  const daysInYear = isLeapYear(exitYear) ? 366 : 365;
  let accruedDaysYtd = 0;

  if (lastWorkingDay >= effectiveStartIso) {
    const startDay = dayOfYearUtc(effectiveStartDate);
    const endDay = dayOfYearUtc(exitDate);
    const activeCalendarDays = Math.max(0, endDay - startDay + 1);
    accruedDaysYtd = round2((employee.annualLeaveTotal * activeCalendarDays) / daysInYear);
  }

  // Derive YTD used days from remaining balance when explicit counter is lower
  const inferredUsed = Math.max(
    employee.annualLeaveUsedYtd,
    Math.max(0, employee.annualLeaveTotal - employee.annualLeaveRemaining)
  );
  const usedDaysYtd = Math.min(inferredUsed, employee.annualLeaveTotal);

  // Use remaining balance capped or accrued-based unused days; ensure consistent pro-rata math
  const proRataUnused = Math.max(0, round2(accruedDaysYtd - usedDaysYtd));
  const unusedLeaveDays = round2(
    Math.max(proRataUnused, Math.min(employee.annualLeaveRemaining, accruedDaysYtd))
  );

  const dailyRateEur = round2(employee.monthlySalaryEur / policy.dailyDivisor);
  const unusedLeavePayoutEur = round2(unusedLeaveDays * dailyRateEur);

  const finalMonth = exitDate.getUTCMonth() + 1;
  const workingDaysInMonth = listWorkingDaysInMonth(exitYear, finalMonth);
  const finalMonthTotalWorkingDays = Math.max(1, workingDaysInMonth.length);
  const workedDaysInFinalMonth = workingDaysInMonth.filter((d) => d <= lastWorkingDay).length;

  const finalMonthSalaryEur = round2(
    (employee.monthlySalaryEur / finalMonthTotalWorkingDays) * workedDaysInFinalMonth
  );
  const totalSettlementEur = round2(unusedLeavePayoutEur + finalMonthSalaryEur);

  return {
    employeeId: employee.id,
    lastWorkingDay,
    monthlySalaryEur: employee.monthlySalaryEur,
    dailyRateEur,
    accruedDaysYtd,
    usedDaysYtd,
    unusedLeaveDays,
    unusedLeavePayoutEur,
    workedDaysInFinalMonth,
    finalMonthTotalWorkingDays,
    finalMonthSalaryEur,
    totalSettlementEur,
  };
}
