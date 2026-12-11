import {
  CompanyPolicy,
  Employee,
  LeaveRequest,
  LeaveType,
  LeaveVerdict,
  SuggestedDateWindow,
} from "../storage/types";
import {
  addBusinessDays,
  addDaysIso,
  countBusinessDays,
  isWorkingDayIso,
  listDatesInRange,
} from "./calendar";

export interface LeaveEvaluationResult {
  businessDays: number;
  calendarDays: number;
  excludedHolidays: Array<{ date: string; nameEn: string; nameRo: string }>;
  weekendDays: number;
  balanceBefore: number;
  balanceAfter: number;
  hasSufficientBalance: boolean;
  departmentSize: number;
  overlapCount: number;
  overlappingEmployeeNames: string[];
  coveragePercent: number;
  thresholdPercent: number;
  verdict: LeaveVerdict;
  suggestedDates: SuggestedDateWindow[];
}

function rangesOverlap(aStart: string, aEnd: string, bStart: string, bEnd: string): boolean {
  return aStart <= bEnd && bStart <= aEnd;
}

export function computeDepartmentCoverageForWindow(params: {
  employee: Employee;
  startDate: string;
  endDate: string;
  employees: Employee[];
  leaveRequests: LeaveRequest[];
  ignoreRequestId?: string;
}): {
  departmentSize: number;
  overlapCount: number;
  overlappingEmployeeNames: string[];
  coveragePercent: number;
} {
  const { employee, startDate, endDate, employees, leaveRequests, ignoreRequestId } = params;

  const deptMembers = employees.filter(
    (emp) =>
      emp.department === employee.department &&
      emp.status !== "offboarded" &&
      emp.status !== "on_maternity_leave"
  );
  const departmentSize = Math.max(1, deptMembers.length);
  const memberIds = new Set(deptMembers.map((m) => m.id));

  const overlappingSet = new Set<string>();
  for (const req of leaveRequests) {
    if (req.id === ignoreRequestId) continue;
    if (req.employeeId === employee.id) continue;
    if (req.status === "rejected") continue;
    if (!memberIds.has(req.employeeId)) continue;
    if (rangesOverlap(startDate, endDate, req.startDate, req.endDate)) {
      overlappingSet.add(req.employeeName);
    }
  }

  // Peak simultaneous absences on any working day in the requested window
  const requestedWorkingDays = listDatesInRange(startDate, endDate).filter(isWorkingDayIso);
  let peakAbsentInDept = 1; // the requester themselves

  if (requestedWorkingDays.length === 0) {
    peakAbsentInDept = 1 + overlappingSet.size;
  } else {
    for (const day of requestedWorkingDays) {
      const absentOnDay = new Set<string>([employee.id]);
      for (const req of leaveRequests) {
        if (req.id === ignoreRequestId) continue;
        if (req.employeeId === employee.id) continue;
        if (req.status === "rejected") continue;
        if (!memberIds.has(req.employeeId)) continue;
        if (req.startDate <= day && day <= req.endDate) {
          absentOnDay.add(req.employeeId);
        }
      }
      if (absentOnDay.size > peakAbsentInDept) {
        peakAbsentInDept = absentOnDay.size;
      }
    }
  }

  const coveragePercent = Math.max(
    0,
    Math.round(((departmentSize - peakAbsentInDept) / departmentSize) * 100)
  );

  return {
    departmentSize,
    overlapCount: overlappingSet.size,
    overlappingEmployeeNames: Array.from(overlappingSet),
    coveragePercent,
  };
}

export function findAlternativeLeaveWindows(params: {
  employee: Employee;
  requestedStartDate: string;
  businessDaysNeeded: number;
  employees: Employee[];
  leaveRequests: LeaveRequest[];
  thresholdPercent: number;
  maxSuggestions?: number;
}): SuggestedDateWindow[] {
  const {
    employee,
    requestedStartDate,
    businessDaysNeeded,
    employees,
    leaveRequests,
    thresholdPercent,
    maxSuggestions = 3,
  } = params;

  if (businessDaysNeeded <= 0) return [];

  const suggestions: SuggestedDateWindow[] = [];
  let cursor = addDaysIso(requestedStartDate, 1);

  for (let i = 0; i < 60 && suggestions.length < maxSuggestions; i++) {
    if (!isWorkingDayIso(cursor)) {
      cursor = addDaysIso(cursor, 1);
      continue;
    }

    const candidateEnd = addBusinessDays(cursor, businessDaysNeeded);
    const cov = computeDepartmentCoverageForWindow({
      employee,
      startDate: cursor,
      endDate: candidateEnd,
      employees,
      leaveRequests,
    });

    if (cov.overlapCount === 0 && cov.coveragePercent >= thresholdPercent) {
      const overlapsPreviousSuggestion = suggestions.some((s) =>
        rangesOverlap(cursor, candidateEnd, s.startDate, s.endDate)
      );
      if (!overlapsPreviousSuggestion) {
        suggestions.push({
          startDate: cursor,
          endDate: candidateEnd,
          businessDays: businessDaysNeeded,
          coveragePercent: cov.coveragePercent,
        });
        // Jump ahead after accepting a window so suggestions offer distinct weeks
        cursor = addDaysIso(candidateEnd, 3);
        continue;
      }
    }

    cursor = addDaysIso(cursor, 1);
  }

  return suggestions;
}

export function evaluateLeaveRequest(params: {
  employee: Employee;
  startDate: string;
  endDate: string;
  leaveType: LeaveType;
  employees: Employee[];
  leaveRequests: LeaveRequest[];
  policy: CompanyPolicy;
  ignoreRequestId?: string;
}): LeaveEvaluationResult {
  const {
    employee,
    startDate,
    endDate,
    leaveType,
    employees,
    leaveRequests,
    policy,
    ignoreRequestId,
  } = params;

  const dayStats = countBusinessDays(startDate, endDate);
  const deductsAnnualBalance = leaveType === "annual";
  const balanceBefore = employee.annualLeaveRemaining;
  const balanceAfter = deductsAnnualBalance
    ? Math.max(0, balanceBefore - dayStats.businessDays)
    : balanceBefore;
  const hasSufficientBalance = !deductsAnnualBalance || dayStats.businessDays <= balanceBefore;

  const cov = computeDepartmentCoverageForWindow({
    employee,
    startDate,
    endDate,
    employees,
    leaveRequests,
    ignoreRequestId,
  });

  const thresholdPercent = policy.coverageWarningThresholdPercent;

  let verdict: LeaveVerdict = "AUTO_ELIGIBLE";
  if (!hasSufficientBalance || dayStats.businessDays === 0) {
    verdict = "INSUFFICIENT_BALANCE";
  } else if (cov.coveragePercent < thresholdPercent || cov.overlapCount > 0) {
    verdict = "NEEDS_MANAGER_REVIEW";
  }

  const suggestedDates =
    verdict === "NEEDS_MANAGER_REVIEW"
      ? findAlternativeLeaveWindows({
          employee,
          requestedStartDate: startDate,
          businessDaysNeeded: Math.max(1, dayStats.businessDays),
          employees,
          leaveRequests,
          thresholdPercent,
        })
      : [];

  return {
    ...dayStats,
    balanceBefore,
    balanceAfter,
    hasSufficientBalance,
    departmentSize: cov.departmentSize,
    overlapCount: cov.overlapCount,
    overlappingEmployeeNames: cov.overlappingEmployeeNames,
    coveragePercent: cov.coveragePercent,
    thresholdPercent,
    verdict,
    suggestedDates,
  };
}
