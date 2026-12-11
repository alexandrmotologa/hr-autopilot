import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  applySupabaseMutation,
  isSupabaseConfigured,
  loadSupabaseWorkspace,
  sanitizeWorkspaceId,
  WorkspaceMutationAction,
} from "@/lib/storage/supabase-server";
import {
  AuditEventSchema,
  CompanyPolicySchema,
  EmployeeSchema,
  LeaveRequestSchema,
  LiquidationResultSchema,
  LocaleSchema,
  OutboxMessageSchema,
  TerminationReasonSchema,
} from "@/lib/storage/types";

const ActionSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("set_locale"), locale: LocaleSchema }),
  z.object({ type: z.literal("reset"), locale: LocaleSchema }),
  z.object({
    type: z.literal("update_policy"),
    policyPatch: CompanyPolicySchema.partial(),
  }),
  z.object({
    type: z.literal("create_employee"),
    employee: EmployeeSchema,
    auditEvents: z.array(AuditEventSchema),
    outboxMessages: z.array(OutboxMessageSchema),
  }),
  z.object({
    type: z.literal("update_employee"),
    employee: EmployeeSchema,
    auditEvent: AuditEventSchema,
  }),
  z.object({
    type: z.literal("submit_leave"),
    request: LeaveRequestSchema,
    auditEvent: AuditEventSchema,
    outboxMessages: z.array(OutboxMessageSchema),
  }),
  z.object({
    type: z.literal("decide_leave"),
    requestId: z.string(),
    decision: z.enum(["approved", "rejected"]),
    decidedBy: z.string(),
    decisionNote: z.string().optional(),
    auditEvent: AuditEventSchema,
    outboxMessages: z.array(OutboxMessageSchema),
  }),
  z.object({
    type: z.literal("complete_offboarding"),
    employeeId: z.string(),
    reason: TerminationReasonSchema,
    lastWorkingDay: z.string(),
    liquidation: LiquidationResultSchema,
    auditEvents: z.array(AuditEventSchema),
    outboxMessages: z.array(OutboxMessageSchema),
  }),
  z.object({
    type: z.literal("complete_milestone"),
    employeeId: z.string(),
    milestoneId: z.string(),
    auditEvent: AuditEventSchema,
  }),
  z.object({
    type: z.literal("append_audit"),
    event: AuditEventSchema,
  }),
  z.object({
    type: z.literal("append_outbox"),
    message: OutboxMessageSchema,
  }),
]);

const PostSchema = z.object({
  workspaceId: z.string().optional(),
  action: ActionSchema,
});

export async function GET(req: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ storageMode: "local", state: null });
  }

  try {
    const ws = sanitizeWorkspaceId(req.nextUrl.searchParams.get("ws"));
    const state = await loadSupabaseWorkspace(ws);
    return NextResponse.json({ storageMode: "supabase", workspaceId: ws, state });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Supabase load failed";
    return NextResponse.json(
      { storageMode: "local", state: null, error: message },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ storageMode: "local", state: null });
  }

  try {
    const body = await req.json();
    const parsed = PostSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid workspace mutation" },
        { status: 400 }
      );
    }

    const ws = sanitizeWorkspaceId(parsed.data.workspaceId);
    const state = await applySupabaseMutation(
      ws,
      parsed.data.action as WorkspaceMutationAction
    );
    return NextResponse.json({ storageMode: "supabase", workspaceId: ws, state });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Supabase mutation failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
