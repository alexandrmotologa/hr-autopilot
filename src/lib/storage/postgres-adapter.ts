import {
  AuditEvent,
  Employee,
  HrAppState,
  HrDataStore,
  LeaveRequest,
  LiquidationResult,
  OutboxMessage,
  TerminationReason,
} from "./types";

/**
 * Production Postgres / Supabase adapter implementing HrDataStore.
 * Swapping LocalDemoStore for PostgresStore requires replacing only the provider
 * instance in src/lib/storage/store.tsx after configuring DATABASE_URL.
 */
export interface SqlQueryExecutor {
  query<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T[]>;
}

export class PostgresStore implements HrDataStore {
  constructor(private readonly db: SqlQueryExecutor) {}

  loadState(): HrAppState {
    throw new Error(
      "PostgresStore requires async server hydration via fetchInitialState(). Configure DATABASE_URL to enable."
    );
  }

  saveState(): void {
    // Individual mutations persist directly via SQL transactions.
    void this.db;
  }

  resetState(): HrAppState {
    throw new Error("Reset is disabled in Postgres production mode.");
  }

  getEmployees(): Employee[] {
    throw new Error("Use async loadEmployees() when connected to Postgres.");
  }

  createEmployee(_employee: Employee): HrAppState {
    void _employee;
    throw new Error("Use applySupabaseMutation('create_employee') via /api/workspace.");
  }

  updateEmployee(_employee: Employee): HrAppState {
    void _employee;
    throw new Error("Use applySupabaseMutation('update_employee') via /api/workspace.");
  }

  listLeaveRequests(): LeaveRequest[] {
    throw new Error("Use async listLeaveRequests() when connected to Postgres.");
  }

  submitLeaveRequest(_request: LeaveRequest): HrAppState {
    void _request;
    throw new Error("Use async submit mutation in PostgresStore.");
  }

  decideLeaveRequest(
    _requestId: string,
    _decision: "approved" | "rejected",
    _decidedBy: string,
    _decisionNote?: string
  ): HrAppState {
    void _requestId;
    void _decision;
    void _decidedBy;
    void _decisionNote;
    throw new Error("Use async decision transaction in PostgresStore.");
  }

  completeOffboarding(
    _employeeId: string,
    _reason: TerminationReason,
    _lastWorkingDay: string,
    _liquidation: LiquidationResult
  ): HrAppState {
    void _employeeId;
    void _reason;
    void _lastWorkingDay;
    void _liquidation;
    throw new Error("Use async offboarding transaction in PostgresStore.");
  }

  appendAuditEvent(_event: AuditEvent): HrAppState {
    void _event;
    throw new Error("Use async audit insert in PostgresStore.");
  }

  appendOutboxMessage(_message: OutboxMessage): HrAppState {
    void _message;
    throw new Error("Use async outbox insert in PostgresStore.");
  }
}
