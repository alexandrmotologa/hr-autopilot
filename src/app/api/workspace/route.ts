import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  consumeScopedRateLimit,
  getClientIpFromRequest,
  hashClientIp,
} from "@/lib/ai/rate-limit";
import {
  applySupabaseMutation,
  doesSupabaseWorkspaceExist,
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

const NEW_WS_PER_IP_DAILY_MAX = 4;
const NEW_WS_GLOBAL_DAILY_MAX = 40;
const WS_WRITE_2M_MAX = 60;
const WS_WRITE_DAILY_MAX = 400;

async function ensureNewWorkspaceAllowed(
  ws: string,
  ipHash: string
): Promise<{ allowed: true } | { allowed: false; reason: string; resetSeconds: number }> {
  if (ws === "default") return { allowed: true };
  const exists = await doesSupabaseWorkspaceExist(ws);
  if (exists) return { allowed: true };

  const ipLimit = await consumeScopedRateLimit({
    key: `ws_new:${ipHash}`,
    burstMax: NEW_WS_PER_IP_DAILY_MAX,
    dailyMax: NEW_WS_PER_IP_DAILY_MAX,
  });
  if (!ipLimit.allowed) {
    return {
      allowed: false,
      reason: "New sandbox workspace limit reached for today",
      resetSeconds: ipLimit.resetSeconds,
    };
  }

  const globalLimit = await consumeScopedRateLimit({
    key: "ws_new:__global__",
    burstMax: NEW_WS_GLOBAL_DAILY_MAX,
    dailyMax: NEW_WS_GLOBAL_DAILY_MAX,
  });
  if (!globalLimit.allowed) {
    return {
      allowed: false,
      reason: "Global sandbox creation limit reached for today",
      resetSeconds: globalLimit.resetSeconds,
    };
  }

  return { allowed: true };
}

export async function GET(req: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ storageMode: "local", state: null });
  }

  try {
    const rawWs =
      req.nextUrl.searchParams.get("ws") ?? req.nextUrl.searchParams.get("workspaceId");
    const ws = sanitizeWorkspaceId(rawWs);
    const ipHash = hashClientIp(getClientIpFromRequest(req));
    const check = await ensureNewWorkspaceAllowed(ws, ipHash);
    if (!check.allowed) {
      return NextResponse.json(
        {
          storageMode: "local",
          state: null,
          error: check.reason,
          resetSeconds: check.resetSeconds,
        },
        { status: 429 }
      );
    }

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
    const ipHash = hashClientIp(getClientIpFromRequest(req));
    const writeRate = await consumeScopedRateLimit({
      key: `ws_write:${ipHash}`,
      burstMax: WS_WRITE_2M_MAX,
      dailyMax: WS_WRITE_DAILY_MAX,
    });
    if (!writeRate.allowed) {
      return NextResponse.json(
        {
          error: "Workspace mutation rate limit exceeded",
          resetSeconds: writeRate.resetSeconds,
        },
        { status: 429 }
      );
    }

    const body = await req.json();
    const parsed = PostSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid workspace mutation" },
        { status: 400 }
      );
    }

    const ws = sanitizeWorkspaceId(parsed.data.workspaceId);
    const check = await ensureNewWorkspaceAllowed(ws, ipHash);
    if (!check.allowed) {
      return NextResponse.json(
        { error: check.reason, resetSeconds: check.resetSeconds },
        { status: 429 }
      );
    }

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
