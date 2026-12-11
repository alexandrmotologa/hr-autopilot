import { createSeedState } from "../data/seed";
import {
  AuditEvent,
  Employee,
  HrAppState,
  HrAppStateSchema,
  HrDataStore,
  LeaveRequest,
  LiquidationResult,
  OutboxMessage,
  TerminationReason,
} from "./types";

export const STORAGE_KEY = "hr_autopilot_state_v1";
export const SETTINGS_STORAGE_KEY = "hr_autopilot_settings_v1";

export function applyCreateEmployee(state: HrAppState, employee: Employee): HrAppState {
  return {
    ...state,
    employees: [employee, ...state.employees],
  };
}

export function applyUpdateEmployee(state: HrAppState, employee: Employee): HrAppState {
  return {
    ...state,
    employees: state.employees.map((e) => (e.id === employee.id ? employee : e)),
  };
}

export function applySubmitLeaveRequest(state: HrAppState, request: LeaveRequest): HrAppState {
  return {
    ...state,
    leaveRequests: [request, ...state.leaveRequests],
  };
}

export function applyDecideLeaveRequest(
  state: HrAppState,
  requestId: string,
  decision: "approved" | "rejected",
  decidedBy: string,
  decisionNote?: string
): HrAppState {
  const target = state.leaveRequests.find((r) => r.id === requestId);
  if (!target || target.status !== "pending") {
    return state;
  }

  const nowIso = new Date().toISOString();
  const updatedRequests = state.leaveRequests.map((r) =>
    r.id === requestId
      ? {
          ...r,
          status: decision,
          decidedBy,
          decidedAt: nowIso,
          decisionNote: decisionNote ?? r.decisionNote,
        }
      : r
  );

  const deductsBalance = decision === "approved" && target.leaveType === "annual";
  const updatedEmployees = state.employees.map((emp) => {
    if (emp.id !== target.employeeId || !deductsBalance) return emp;
    const nextRemaining = Math.max(0, emp.annualLeaveRemaining - target.businessDays);
    return {
      ...emp,
      annualLeaveRemaining: nextRemaining,
      annualLeaveUsedYtd: emp.annualLeaveUsedYtd + target.businessDays,
    };
  });

  return {
    ...state,
    employees: updatedEmployees,
    leaveRequests: updatedRequests,
  };
}

export function applyCompleteOffboarding(
  state: HrAppState,
  employeeId: string,
  reason: TerminationReason,
  lastWorkingDay: string,
  liquidation: LiquidationResult
): HrAppState {
  const nowIso = new Date().toISOString();
  const updatedEmployees = state.employees.map((emp) => {
    if (emp.id !== employeeId) return emp;
    return {
      ...emp,
      status: "offboarded" as const,
      offboardedAt: nowIso,
      terminationReason: reason,
      lastWorkingDay,
      liquidationSummary: liquidation,
      hardware: emp.hardware.map((h) => ({ ...h, returned: true })),
    };
  });

  return {
    ...state,
    employees: updatedEmployees,
  };
}

export function applyCompleteProbationMilestone(
  state: HrAppState,
  employeeId: string,
  milestoneId: string
): HrAppState {
  const nowIso = new Date().toISOString();
  return {
    ...state,
    employees: state.employees.map((emp) => {
      if (emp.id !== employeeId) return emp;
      return {
        ...emp,
        probationMilestones: emp.probationMilestones.map((m) =>
          m.id === milestoneId ? { ...m, completed: true, completedAt: nowIso } : m
        ),
      };
    }),
  };
}

export class LocalDemoStore implements HrDataStore {
  private readRaw(): HrAppState {
    if (typeof window === "undefined") {
      return createSeedState();
    }
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const seed = createSeedState();
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
        return seed;
      }
      const parsed = HrAppStateSchema.safeParse(JSON.parse(raw));
      if (!parsed.success) {
        const seed = createSeedState();
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
        return seed;
      }
      return parsed.data;
    } catch {
      return createSeedState();
    }
  }

  loadState(): HrAppState {
    return this.readRaw();
  }

  saveState(state: HrAppState): void {
    if (typeof window === "undefined") return;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  resetState(): HrAppState {
    const seed = createSeedState();
    this.saveState(seed);
    return seed;
  }

  getEmployees(): Employee[] {
    return this.readRaw().employees;
  }

  createEmployee(employee: Employee): HrAppState {
    const next = applyCreateEmployee(this.readRaw(), employee);
    this.saveState(next);
    return next;
  }

  updateEmployee(employee: Employee): HrAppState {
    const next = applyUpdateEmployee(this.readRaw(), employee);
    this.saveState(next);
    return next;
  }

  listLeaveRequests(): LeaveRequest[] {
    return this.readRaw().leaveRequests;
  }

  submitLeaveRequest(request: LeaveRequest): HrAppState {
    const next = applySubmitLeaveRequest(this.readRaw(), request);
    this.saveState(next);
    return next;
  }

  decideLeaveRequest(
    requestId: string,
    decision: "approved" | "rejected",
    decidedBy: string,
    decisionNote?: string
  ): HrAppState {
    const next = applyDecideLeaveRequest(
      this.readRaw(),
      requestId,
      decision,
      decidedBy,
      decisionNote
    );
    this.saveState(next);
    return next;
  }

  completeOffboarding(
    employeeId: string,
    reason: TerminationReason,
    lastWorkingDay: string,
    liquidation: LiquidationResult
  ): HrAppState {
    const next = applyCompleteOffboarding(
      this.readRaw(),
      employeeId,
      reason,
      lastWorkingDay,
      liquidation
    );
    this.saveState(next);
    return next;
  }

  appendAuditEvent(event: AuditEvent): HrAppState {
    const current = this.readRaw();
    const next: HrAppState = {
      ...current,
      auditLog: [event, ...current.auditLog],
      metrics: {
        automatedTasksCount:
          current.metrics.automatedTasksCount + (event.actor === "AI_AUTOPILOT" ? 1 : 0),
        minutesSavedTotal: current.metrics.minutesSavedTotal + event.minutesSaved,
      },
    };
    this.saveState(next);
    return next;
  }

  appendOutboxMessage(message: OutboxMessage): HrAppState {
    const current = this.readRaw();
    const next: HrAppState = {
      ...current,
      outbox: [message, ...current.outbox],
    };
    this.saveState(next);
    return next;
  }
}
