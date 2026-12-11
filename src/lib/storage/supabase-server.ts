import { createSeedState } from "../data/seed";
import {
  applyCompleteOffboarding,
  applyCompleteProbationMilestone,
  applyCreateEmployee,
  applyDecideLeaveRequest,
  applySubmitLeaveRequest,
} from "./local-store";
import {
  AuditEvent,
  CompanyPolicy,
  Employee,
  EmployeeSchema,
  HrAppState,
  HrAppStateSchema,
  LeaveRequest,
  LeaveRequestSchema,
  LiquidationResult,
  Locale,
  OutboxMessage,
  TerminationReason,
} from "./types";

export interface SupabaseServerConfig {
  url: string;
  apiKey: string;
  serverSecret: string;
}

export function getSupabaseConfig(): SupabaseServerConfig | null {
  const url = process.env.SUPABASE_URL?.trim();
  const apiKey = process.env.SUPABASE_API_KEY?.trim();
  const serverSecret = process.env.HR_SERVER_DB_SECRET?.trim();
  if (!url || !apiKey || !serverSecret) return null;
  return { url: url.replace(/\/$/, ""), apiKey, serverSecret };
}

export function isSupabaseConfigured(): boolean {
  return getSupabaseConfig() !== null;
}

export function sanitizeWorkspaceId(raw?: string | null): string {
  const clean = (raw ?? "default").trim().replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 32);
  return clean || "default";
}

export async function sbFetch<T = unknown>(path: string, init: RequestInit = {}): Promise<T> {
  const cfg = getSupabaseConfig();
  if (!cfg) {
    throw new Error("Supabase server configuration is not available.");
  }

  const headers = new Headers(init.headers);
  headers.set("apikey", cfg.apiKey);
  headers.set("Authorization", `Bearer ${cfg.apiKey}`);
  headers.set("x-hr-server-secret", cfg.serverSecret);
  if (init.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const res = await fetch(`${cfg.url}/rest/v1/${path}`, {
    ...init,
    headers,
    cache: "no-store",
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Supabase REST ${res.status}: ${errText.slice(0, 200)}`);
  }

  if (res.status === 204) return undefined as T;
  const text = await res.text();
  if (!text) return undefined as T;
  return JSON.parse(text) as T;
}

interface WorkspaceRow {
  id: string;
  version: number;
  locale: Locale;
  policy: CompanyPolicy;
  metrics: { automatedTasksCount: number; minutesSavedTotal: number };
}

interface EmployeeRow {
  workspace_id: string;
  id: string;
  full_name: string;
  email: string;
  role: string;
  department: Employee["department"];
  monthly_salary_eur: number | string;
  start_date: string;
  status: Employee["status"];
  contract_type: Employee["contractType"];
  annual_leave_total: number;
  annual_leave_remaining: number;
  annual_leave_used_ytd: number;
  manager_name: string | null;
  tools: string[];
  hardware: Employee["hardware"];
  skills: string[];
  probation_end_date: string | null;
  probation_milestones: Employee["probationMilestones"];
  offboarded_at: string | null;
  termination_reason: Employee["terminationReason"] | null;
  last_working_day: string | null;
  liquidation_summary: LiquidationResult | null;
  sort_order: number;
}

interface LeaveRow {
  workspace_id: string;
  id: string;
  employee_id: string;
  employee_name: string;
  department: LeaveRequest["department"];
  leave_type: LeaveRequest["leaveType"];
  start_date: string;
  end_date: string;
  business_days: number;
  reason: string;
  submitted_via: LeaveRequest["submittedVia"];
  status: LeaveRequest["status"];
  verdict: LeaveRequest["verdict"];
  balance_before: number;
  balance_after: number;
  overlap_count: number;
  overlapping_employee_names: string[];
  coverage_percent: number;
  suggested_dates: LeaveRequest["suggestedDates"];
  decided_by: string | null;
  decided_at: string | null;
  decision_note: string | null;
  created_at: string;
}

interface AuditRow {
  workspace_id: string;
  id: string;
  timestamp: string;
  actor: AuditEvent["actor"];
  actor_name: string;
  workflow: AuditEvent["workflow"];
  summary_en: string;
  summary_ro: string;
  minutes_saved: number;
}

interface OutboxRow {
  workspace_id: string;
  id: string;
  timestamp: string;
  channel: OutboxMessage["channel"];
  recipient: string;
  subject: string;
  subject_ro: string | null;
  body_preview: string;
  body_preview_ro: string | null;
  payload_json: Record<string, unknown>;
  delivery_status: OutboxMessage["deliveryStatus"];
  workflow: OutboxMessage["workflow"];
}

function mapEmployeeToRow(workspaceId: string, emp: Employee, sortOrder: number): EmployeeRow {
  return {
    workspace_id: workspaceId,
    id: emp.id,
    full_name: emp.fullName,
    email: emp.email,
    role: emp.role,
    department: emp.department,
    monthly_salary_eur: emp.monthlySalaryEur,
    start_date: emp.startDate,
    status: emp.status,
    contract_type: emp.contractType,
    annual_leave_total: emp.annualLeaveTotal,
    annual_leave_remaining: emp.annualLeaveRemaining,
    annual_leave_used_ytd: emp.annualLeaveUsedYtd,
    manager_name: emp.managerName ?? null,
    tools: emp.tools,
    hardware: emp.hardware,
    skills: emp.skills,
    probation_end_date: emp.probationEndDate ?? null,
    probation_milestones: emp.probationMilestones,
    offboarded_at: emp.offboardedAt ?? null,
    termination_reason: emp.terminationReason ?? null,
    last_working_day: emp.lastWorkingDay ?? null,
    liquidation_summary: emp.liquidationSummary ?? null,
    sort_order: sortOrder,
  };
}

function mapRowToEmployee(row: EmployeeRow): Employee {
  return EmployeeSchema.parse({
    id: row.id,
    fullName: row.full_name,
    email: row.email,
    role: row.role,
    department: row.department,
    monthlySalaryEur: Number(row.monthly_salary_eur),
    startDate: row.start_date,
    status: row.status,
    contractType: row.contract_type,
    annualLeaveTotal: row.annual_leave_total,
    annualLeaveRemaining: row.annual_leave_remaining,
    annualLeaveUsedYtd: row.annual_leave_used_ytd,
    managerName: row.manager_name ?? undefined,
    tools: row.tools ?? [],
    hardware: row.hardware ?? [],
    skills: row.skills ?? [],
    probationEndDate: row.probation_end_date ?? undefined,
    probationMilestones: row.probation_milestones ?? [],
    offboardedAt: row.offboarded_at ?? undefined,
    terminationReason: row.termination_reason ?? undefined,
    lastWorkingDay: row.last_working_day ?? undefined,
    liquidationSummary: row.liquidation_summary ?? undefined,
  });
}

function mapLeaveToRow(workspaceId: string, req: LeaveRequest): LeaveRow {
  return {
    workspace_id: workspaceId,
    id: req.id,
    employee_id: req.employeeId,
    employee_name: req.employeeName,
    department: req.department,
    leave_type: req.leaveType,
    start_date: req.startDate,
    end_date: req.endDate,
    business_days: req.businessDays,
    reason: req.reason,
    submitted_via: req.submittedVia,
    status: req.status,
    verdict: req.verdict,
    balance_before: req.balanceBefore,
    balance_after: req.balanceAfter,
    overlap_count: req.overlapCount,
    overlapping_employee_names: req.overlappingEmployeeNames,
    coverage_percent: req.coveragePercent,
    suggested_dates: req.suggestedDates,
    decided_by: req.decidedBy ?? null,
    decided_at: req.decidedAt ?? null,
    decision_note: req.decisionNote ?? null,
    created_at: req.createdAt,
  };
}

function mapRowToLeave(row: LeaveRow): LeaveRequest {
  return LeaveRequestSchema.parse({
    id: row.id,
    employeeId: row.employee_id,
    employeeName: row.employee_name,
    department: row.department,
    leaveType: row.leave_type,
    startDate: row.start_date,
    endDate: row.end_date,
    businessDays: row.business_days,
    reason: row.reason,
    submittedVia: row.submitted_via,
    status: row.status,
    verdict: row.verdict,
    balanceBefore: row.balance_before,
    balanceAfter: row.balance_after,
    overlapCount: row.overlap_count,
    overlappingEmployeeNames: row.overlapping_employee_names ?? [],
    coveragePercent: row.coverage_percent,
    suggestedDates: row.suggested_dates ?? [],
    decidedBy: row.decided_by ?? undefined,
    decidedAt: row.decided_at ?? undefined,
    decisionNote: row.decision_note ?? undefined,
    createdAt: row.created_at,
  });
}

function mapAuditToRow(workspaceId: string, ev: AuditEvent): AuditRow {
  return {
    workspace_id: workspaceId,
    id: ev.id,
    timestamp: ev.timestamp,
    actor: ev.actor,
    actor_name: ev.actorName,
    workflow: ev.workflow,
    summary_en: ev.summaryEn,
    summary_ro: ev.summaryRo,
    minutes_saved: ev.minutesSaved,
  };
}

function mapRowToAudit(row: AuditRow): AuditEvent {
  return {
    id: row.id,
    timestamp: row.timestamp,
    actor: row.actor,
    actorName: row.actor_name,
    workflow: row.workflow,
    summaryEn: row.summary_en,
    summaryRo: row.summary_ro,
    minutesSaved: row.minutes_saved,
  };
}

function mapOutboxToRow(workspaceId: string, msg: OutboxMessage): OutboxRow {
  return {
    workspace_id: workspaceId,
    id: msg.id,
    timestamp: msg.timestamp,
    channel: msg.channel,
    recipient: msg.recipient,
    subject: msg.subject,
    subject_ro: msg.subjectRo ?? null,
    body_preview: msg.bodyPreview,
    body_preview_ro: msg.bodyPreviewRo ?? null,
    payload_json: msg.payloadJson,
    delivery_status: msg.deliveryStatus,
    workflow: msg.workflow,
  };
}

function mapRowToOutbox(row: OutboxRow): OutboxMessage {
  return {
    id: row.id,
    timestamp: row.timestamp,
    channel: row.channel,
    recipient: row.recipient,
    subject: row.subject,
    subjectRo: row.subject_ro ?? undefined,
    bodyPreview: row.body_preview,
    bodyPreviewRo: row.body_preview_ro ?? undefined,
    payloadJson: row.payload_json ?? {},
    deliveryStatus: row.delivery_status,
    workflow: row.workflow,
  };
}

export async function seedSupabaseWorkspace(
  workspaceId: string,
  locale: Locale = "en"
): Promise<HrAppState> {
  const ws = sanitizeWorkspaceId(workspaceId);
  const encodedWs = encodeURIComponent(ws);
  const seed = createSeedState();
  seed.locale = locale;

  // Keep parent workspace row alive via upsert so concurrent reads/resets never hit FK 23503
  await sbFetch("hr_autopilot_workspaces?on_conflict=id", {
    method: "POST",
    headers: { Prefer: "resolution=merge-duplicates" },
    body: JSON.stringify({
      id: ws,
      version: seed.version,
      locale: seed.locale,
      policy: seed.policy,
      metrics: seed.metrics,
      updated_at: new Date().toISOString(),
    }),
  });

  await Promise.all([
    sbFetch(`hr_autopilot_employees?workspace_id=eq.${encodedWs}`, { method: "DELETE" }),
    sbFetch(`hr_autopilot_leave_requests?workspace_id=eq.${encodedWs}`, { method: "DELETE" }),
    sbFetch(`hr_autopilot_audit_log?workspace_id=eq.${encodedWs}`, { method: "DELETE" }),
    sbFetch(`hr_autopilot_outbox?workspace_id=eq.${encodedWs}`, { method: "DELETE" }),
  ]);

  if (seed.employees.length > 0) {
    await sbFetch("hr_autopilot_employees?on_conflict=workspace_id,id", {
      method: "POST",
      headers: { Prefer: "resolution=merge-duplicates" },
      body: JSON.stringify(
        seed.employees.map((emp, idx) => mapEmployeeToRow(ws, emp, (idx + 1) * 10))
      ),
    });
  }

  if (seed.leaveRequests.length > 0) {
    await sbFetch("hr_autopilot_leave_requests?on_conflict=workspace_id,id", {
      method: "POST",
      headers: { Prefer: "resolution=merge-duplicates" },
      body: JSON.stringify(seed.leaveRequests.map((req) => mapLeaveToRow(ws, req))),
    });
  }

  if (seed.auditLog.length > 0) {
    await sbFetch("hr_autopilot_audit_log?on_conflict=workspace_id,id", {
      method: "POST",
      headers: { Prefer: "resolution=merge-duplicates" },
      body: JSON.stringify(seed.auditLog.map((ev) => mapAuditToRow(ws, ev))),
    });
  }

  if (seed.outbox.length > 0) {
    await sbFetch("hr_autopilot_outbox?on_conflict=workspace_id,id", {
      method: "POST",
      headers: { Prefer: "resolution=merge-duplicates" },
      body: JSON.stringify(seed.outbox.map((msg) => mapOutboxToRow(ws, msg))),
    });
  }

  return seed;
}

export async function doesSupabaseWorkspaceExist(workspaceId: string): Promise<boolean> {
  const ws = sanitizeWorkspaceId(workspaceId);
  const encodedWs = encodeURIComponent(ws);
  const rows = await sbFetch<Array<{ id: string }>>(
    `hr_autopilot_workspaces?id=eq.${encodedWs}&select=id&limit=1`
  );
  return Array.isArray(rows) && rows.length > 0;
}

export async function loadSupabaseWorkspace(workspaceId = "default"): Promise<HrAppState> {
  const ws = sanitizeWorkspaceId(workspaceId);
  const encodedWs = encodeURIComponent(ws);

  const workspaces = await sbFetch<WorkspaceRow[]>(
    `hr_autopilot_workspaces?id=eq.${encodedWs}&select=id,version,locale,policy,metrics`
  );

  if (!workspaces || workspaces.length === 0) {
    return seedSupabaseWorkspace(ws, "en");
  }

  const workspace = workspaces[0];
  const [empRows, leaveRows, auditRows, outboxRows] = await Promise.all([
    sbFetch<EmployeeRow[]>(
      `hr_autopilot_employees?workspace_id=eq.${encodedWs}&order=sort_order.asc,id.asc`
    ),
    sbFetch<LeaveRow[]>(
      `hr_autopilot_leave_requests?workspace_id=eq.${encodedWs}&order=created_at.desc`
    ),
    sbFetch<AuditRow[]>(
      `hr_autopilot_audit_log?workspace_id=eq.${encodedWs}&order=timestamp.desc`
    ),
    sbFetch<OutboxRow[]>(
      `hr_autopilot_outbox?workspace_id=eq.${encodedWs}&order=timestamp.desc`
    ),
  ]);

  return HrAppStateSchema.parse({
    version: workspace.version,
    locale: workspace.locale,
    employees: empRows.map(mapRowToEmployee),
    leaveRequests: leaveRows.map(mapRowToLeave),
    auditLog: auditRows.map(mapRowToAudit),
    outbox: outboxRows.map(mapRowToOutbox),
    policy: workspace.policy,
    metrics: workspace.metrics,
  });
}

export type WorkspaceMutationAction =
  | { type: "set_locale"; locale: Locale }
  | { type: "reset"; locale: Locale }
  | { type: "update_policy"; policyPatch: Partial<CompanyPolicy> }
  | {
      type: "create_employee";
      employee: Employee;
      auditEvents: AuditEvent[];
      outboxMessages: OutboxMessage[];
    }
  | {
      type: "update_employee";
      employee: Employee;
      auditEvent: AuditEvent;
    }
  | {
      type: "submit_leave";
      request: LeaveRequest;
      auditEvent: AuditEvent;
      outboxMessages: OutboxMessage[];
    }
  | {
      type: "decide_leave";
      requestId: string;
      decision: "approved" | "rejected";
      decidedBy: string;
      decisionNote?: string;
      auditEvent: AuditEvent;
      outboxMessages: OutboxMessage[];
    }
  | {
      type: "complete_offboarding";
      employeeId: string;
      reason: TerminationReason;
      lastWorkingDay: string;
      liquidation: LiquidationResult;
      auditEvents: AuditEvent[];
      outboxMessages: OutboxMessage[];
    }
  | {
      type: "complete_milestone";
      employeeId: string;
      milestoneId: string;
      auditEvent: AuditEvent;
    }
  | { type: "append_audit"; event: AuditEvent }
  | { type: "append_outbox"; message: OutboxMessage };

async function patchWorkspaceMetrics(
  ws: string,
  metrics: { automatedTasksCount: number; minutesSavedTotal: number }
) {
  await sbFetch(`hr_autopilot_workspaces?id=eq.${encodeURIComponent(ws)}`, {
    method: "PATCH",
    body: JSON.stringify({
      metrics,
      updated_at: new Date().toISOString(),
    }),
  });
}

async function insertAuditAndOutbox(
  ws: string,
  auditEvents: AuditEvent[],
  outboxMessages: OutboxMessage[]
) {
  if (auditEvents.length > 0) {
    await sbFetch("hr_autopilot_audit_log?on_conflict=workspace_id,id", {
      method: "POST",
      headers: { Prefer: "resolution=merge-duplicates" },
      body: JSON.stringify(auditEvents.map((e) => mapAuditToRow(ws, e))),
    });
  }
  if (outboxMessages.length > 0) {
    await sbFetch("hr_autopilot_outbox?on_conflict=workspace_id,id", {
      method: "POST",
      headers: { Prefer: "resolution=merge-duplicates" },
      body: JSON.stringify(outboxMessages.map((m) => mapOutboxToRow(ws, m))),
    });
  }
}

export async function applySupabaseMutation(
  workspaceId: string,
  action: WorkspaceMutationAction
): Promise<HrAppState> {
  const ws = sanitizeWorkspaceId(workspaceId);
  const encodedWs = encodeURIComponent(ws);

  if (action.type === "reset") {
    return seedSupabaseWorkspace(ws, action.locale);
  }

  const current = await loadSupabaseWorkspace(ws);

  if (action.type === "set_locale") {
    await sbFetch(`hr_autopilot_workspaces?id=eq.${encodedWs}`, {
      method: "PATCH",
      body: JSON.stringify({ locale: action.locale, updated_at: new Date().toISOString() }),
    });
    return { ...current, locale: action.locale };
  }

  if (action.type === "update_policy") {
    const nextPolicy = { ...current.policy, ...action.policyPatch };
    await sbFetch(`hr_autopilot_workspaces?id=eq.${encodedWs}`, {
      method: "PATCH",
      body: JSON.stringify({ policy: nextPolicy, updated_at: new Date().toISOString() }),
    });
    return { ...current, policy: nextPolicy };
  }

  if (action.type === "create_employee") {
    const withEmp = applyCreateEmployee(current, action.employee);
    const nextMetrics = {
      automatedTasksCount: current.metrics.automatedTasksCount + 4,
      minutesSavedTotal: current.metrics.minutesSavedTotal + 90,
    };
    await Promise.all([
      sbFetch("hr_autopilot_employees?on_conflict=workspace_id,id", {
        method: "POST",
        headers: { Prefer: "resolution=merge-duplicates" },
        body: JSON.stringify(mapEmployeeToRow(ws, action.employee, 0)),
      }),
      patchWorkspaceMetrics(ws, nextMetrics),
      insertAuditAndOutbox(ws, action.auditEvents, action.outboxMessages),
    ]);
    return {
      ...withEmp,
      auditLog: [...action.auditEvents, ...withEmp.auditLog],
      outbox: [...action.outboxMessages, ...withEmp.outbox],
      metrics: nextMetrics,
    };
  }

  if (action.type === "update_employee") {
    const existingIdx = current.employees.findIndex((e) => e.id === action.employee.id);
    const updatedEmployees = current.employees.map((e) =>
      e.id === action.employee.id ? action.employee : e
    );
    const nextMetrics = {
      automatedTasksCount: current.metrics.automatedTasksCount,
      minutesSavedTotal: current.metrics.minutesSavedTotal + action.auditEvent.minutesSaved,
    };
    await Promise.all([
      sbFetch("hr_autopilot_employees?on_conflict=workspace_id,id", {
        method: "POST",
        headers: { Prefer: "resolution=merge-duplicates" },
        body: JSON.stringify(
          mapEmployeeToRow(ws, action.employee, existingIdx >= 0 ? (existingIdx + 1) * 10 : 5)
        ),
      }),
      patchWorkspaceMetrics(ws, nextMetrics),
      insertAuditAndOutbox(ws, [action.auditEvent], []),
    ]);
    return {
      ...current,
      employees: updatedEmployees,
      auditLog: [action.auditEvent, ...current.auditLog],
      metrics: nextMetrics,
    };
  }

  if (action.type === "submit_leave") {
    const next = applySubmitLeaveRequest(current, action.request);
    const nextMetrics = {
      automatedTasksCount: current.metrics.automatedTasksCount + 1,
      minutesSavedTotal: current.metrics.minutesSavedTotal + 15,
    };
    await Promise.all([
      sbFetch("hr_autopilot_leave_requests?on_conflict=workspace_id,id", {
        method: "POST",
        headers: { Prefer: "resolution=merge-duplicates" },
        body: JSON.stringify(mapLeaveToRow(ws, action.request)),
      }),
      patchWorkspaceMetrics(ws, nextMetrics),
      insertAuditAndOutbox(ws, [action.auditEvent], action.outboxMessages),
    ]);
    return {
      ...next,
      auditLog: [action.auditEvent, ...next.auditLog],
      outbox: [...action.outboxMessages, ...next.outbox],
      metrics: nextMetrics,
    };
  }

  if (action.type === "decide_leave") {
    const next = applyDecideLeaveRequest(
      current,
      action.requestId,
      action.decision,
      action.decidedBy,
      action.decisionNote
    );
    const updatedReq = next.leaveRequests.find((r) => r.id === action.requestId);
    const updatedEmp = updatedReq
      ? next.employees.find((e) => e.id === updatedReq.employeeId)
      : undefined;
    const nextMetrics = {
      automatedTasksCount: current.metrics.automatedTasksCount + 1,
      minutesSavedTotal: current.metrics.minutesSavedTotal + 10,
    };

    const ops: Promise<unknown>[] = [
      patchWorkspaceMetrics(ws, nextMetrics),
      insertAuditAndOutbox(ws, [action.auditEvent], action.outboxMessages),
    ];
    if (updatedReq) {
      ops.push(
        sbFetch(
          `hr_autopilot_leave_requests?workspace_id=eq.${encodedWs}&id=eq.${encodeURIComponent(updatedReq.id)}`,
          {
            method: "PATCH",
            body: JSON.stringify({
              status: updatedReq.status,
              decided_by: updatedReq.decidedBy ?? null,
              decided_at: updatedReq.decidedAt ?? null,
              decision_note: updatedReq.decisionNote ?? null,
            }),
          }
        )
      );
    }
    if (updatedEmp) {
      ops.push(
        sbFetch(
          `hr_autopilot_employees?workspace_id=eq.${encodedWs}&id=eq.${encodeURIComponent(updatedEmp.id)}`,
          {
            method: "PATCH",
            body: JSON.stringify({
              annual_leave_remaining: updatedEmp.annualLeaveRemaining,
              annual_leave_used_ytd: updatedEmp.annualLeaveUsedYtd,
              updated_at: new Date().toISOString(),
            }),
          }
        )
      );
    }
    await Promise.all(ops);

    return {
      ...next,
      auditLog: [action.auditEvent, ...next.auditLog],
      outbox: [...action.outboxMessages, ...next.outbox],
      metrics: nextMetrics,
    };
  }

  if (action.type === "complete_offboarding") {
    const next = applyCompleteOffboarding(
      current,
      action.employeeId,
      action.reason,
      action.lastWorkingDay,
      action.liquidation
    );
    const updatedEmp = next.employees.find((e) => e.id === action.employeeId);
    const nextMetrics = {
      automatedTasksCount: current.metrics.automatedTasksCount + 3,
      minutesSavedTotal: current.metrics.minutesSavedTotal + 65,
    };

    const ops: Promise<unknown>[] = [
      patchWorkspaceMetrics(ws, nextMetrics),
      insertAuditAndOutbox(ws, action.auditEvents, action.outboxMessages),
    ];
    if (updatedEmp) {
      ops.push(
        sbFetch(
          `hr_autopilot_employees?workspace_id=eq.${encodedWs}&id=eq.${encodeURIComponent(updatedEmp.id)}`,
          {
            method: "PATCH",
            body: JSON.stringify({
              status: updatedEmp.status,
              offboarded_at: updatedEmp.offboardedAt ?? null,
              termination_reason: updatedEmp.terminationReason ?? null,
              last_working_day: updatedEmp.lastWorkingDay ?? null,
              liquidation_summary: updatedEmp.liquidationSummary ?? null,
              hardware: updatedEmp.hardware,
              updated_at: new Date().toISOString(),
            }),
          }
        )
      );
    }
    await Promise.all(ops);

    return {
      ...next,
      auditLog: [...action.auditEvents, ...next.auditLog],
      outbox: [...action.outboxMessages, ...next.outbox],
      metrics: nextMetrics,
    };
  }

  if (action.type === "complete_milestone") {
    const next = applyCompleteProbationMilestone(current, action.employeeId, action.milestoneId);
    const updatedEmp = next.employees.find((e) => e.id === action.employeeId);
    const nextMetrics = {
      automatedTasksCount: current.metrics.automatedTasksCount + 1,
      minutesSavedTotal: current.metrics.minutesSavedTotal + 10,
    };
    const ops: Promise<unknown>[] = [
      patchWorkspaceMetrics(ws, nextMetrics),
      insertAuditAndOutbox(ws, [action.auditEvent], []),
    ];
    if (updatedEmp) {
      ops.push(
        sbFetch(
          `hr_autopilot_employees?workspace_id=eq.${encodedWs}&id=eq.${encodeURIComponent(updatedEmp.id)}`,
          {
            method: "PATCH",
            body: JSON.stringify({
              probation_milestones: updatedEmp.probationMilestones,
              updated_at: new Date().toISOString(),
            }),
          }
        )
      );
    }
    await Promise.all(ops);

    return {
      ...next,
      auditLog: [action.auditEvent, ...next.auditLog],
      metrics: nextMetrics,
    };
  }

  if (action.type === "append_audit") {
    const nextMetrics = {
      automatedTasksCount:
        current.metrics.automatedTasksCount + (action.event.actor === "AI_AUTOPILOT" ? 1 : 0),
      minutesSavedTotal: current.metrics.minutesSavedTotal + action.event.minutesSaved,
    };
    await Promise.all([
      patchWorkspaceMetrics(ws, nextMetrics),
      insertAuditAndOutbox(ws, [action.event], []),
    ]);
    return {
      ...current,
      auditLog: [action.event, ...current.auditLog],
      metrics: nextMetrics,
    };
  }

  if (action.type === "append_outbox") {
    await insertAuditAndOutbox(ws, [], [action.message]);
    return {
      ...current,
      outbox: [action.message, ...current.outbox],
    };
  }

  return current;
}
