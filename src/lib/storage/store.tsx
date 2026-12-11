"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createSeedState } from "../data/seed";
import { getDictionary, type Dictionary } from "../i18n";
import { formatEngineLabel, formatVerdictLabel } from "../i18n/labels";
import { RateLimitInfo } from "../ai/rate-limit";
import {
  applyCompleteOffboarding,
  applyCompleteProbationMilestone,
  applyCreateEmployee,
  applyDecideLeaveRequest,
  applySubmitLeaveRequest,
  applyUpdateEmployee,
  LocalDemoStore,
  SETTINGS_STORAGE_KEY,
} from "./local-store";
import { WorkspaceMutationAction } from "./supabase-server";
import {
  AiNoticeReason,
  AiSettings,
  AuditEvent,
  CompanyPolicy,
  Employee,
  HrAppState,
  LeaveRequest,
  LiquidationResult,
  Locale,
  OutboxMessage,
  TerminationReason,
} from "./types";

const DEFAULT_SETTINGS: AiSettings = {
  provider: "auto",
  apiKey: "",
  model: "",
  webhookUrl: "",
};

export interface RateLimitNoticeState extends RateLimitInfo {
  expiresAtMs: number;
  noticeReason: AiNoticeReason;
  hasCountdown: boolean;
}

export type AppToastTone = "success" | "info" | "warning" | "error";

export interface AppToast {
  id: string;
  tone: AppToastTone;
  title: string;
  description?: string;
}

interface HrContextValue {
  state: HrAppState;
  hydrated: boolean;
  storageMode: "supabase" | "local";
  workspaceId: string;
  serverProviders: string[];
  telegramConfigured: boolean;
  lastRateLimit: RateLimitNoticeState | null;
  toasts: AppToast[];
  dict: Dictionary;
  settings: AiSettings;
  setLocale: (locale: Locale) => void;
  resetDemo: () => Promise<void>;
  updateSettings: (next: AiSettings, policyPatch?: Partial<CompanyPolicy>) => Promise<void>;
  getAiHeaders: (includeJsonContentType?: boolean) => Record<string, string>;
  pushToast: (toast: Omit<AppToast, "id">) => void;
  dismissToast: (id: string) => void;
  notifyRateLimit: (
    limited?: boolean,
    info?: RateLimitInfo,
    noticeReason?: AiNoticeReason
  ) => void;
  dismissRateLimit: () => void;
  dispatchOutbox: (msg: Omit<OutboxMessage, "id" | "timestamp" | "deliveryStatus">) => Promise<void>;
  recordAudit: (event: Omit<AuditEvent, "id" | "timestamp">) => void;
  approveOnboarding: (params: {
    employee: Employee;
    approvedBy: string;
    aiEngine: string;
  }) => Promise<void>;
  addEmployee: (employee: Employee, addedBy: string) => Promise<void>;
  updateEmployee: (params: {
    employee: Employee;
    updatedBy: string;
  }) => Promise<void>;
  submitLeave: (request: LeaveRequest) => Promise<void>;
  decideLeave: (params: {
    requestId: string;
    decision: "approved" | "rejected";
    decidedBy: string;
    decisionNote?: string;
  }) => Promise<void>;
  finalizeOffboarding: (params: {
    employee: Employee;
    reason: TerminationReason;
    lastWorkingDay: string;
    liquidation: LiquidationResult;
    finalizedBy: string;
  }) => Promise<void>;
  completeMilestone: (employeeId: string, milestoneId: string) => void;
}

const HrContext = createContext<HrContextValue | null>(null);
const storeInstance = new LocalDemoStore();

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function readWorkspaceIdFromUrl(): string {
  if (typeof window === "undefined") return "default";
  const raw = new URLSearchParams(window.location.search).get("ws") ?? "default";
  const clean = raw.trim().replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 32);
  return clean || "default";
}

export function HrProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<HrAppState>(() => createSeedState());
  const [settings, setSettings] = useState<AiSettings>(DEFAULT_SETTINGS);
  const [hydrated, setHydrated] = useState(false);
  const [storageMode, setStorageMode] = useState<"supabase" | "local">("local");
  const [workspaceId, setWorkspaceId] = useState("default");
  const [serverProviders, setServerProviders] = useState<string[]>([]);
  const [telegramConfigured, setTelegramConfigured] = useState(false);
  const [webhookConfigured, setWebhookConfigured] = useState(false);
  const [lastRateLimit, setLastRateLimit] = useState<RateLimitNoticeState | null>(null);
  const [toasts, setToasts] = useState<AppToast[]>([]);
  const rateLimitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const toastTimersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());
  const mutationPendingRef = useRef(0);
  const storageModeRef = useRef<"supabase" | "local">("local");

  const persistLocal = useCallback((updater: (prev: HrAppState) => HrAppState) => {
    setState((prev) => {
      const next = updater(prev);
      storeInstance.saveState(next);
      return next;
    });
  }, []);

  const syncRemote = useCallback(
    async (wsId: string, action: WorkspaceMutationAction) => {
      if (storageModeRef.current !== "supabase") return;
      mutationPendingRef.current += 1;
      try {
        const res = await fetch("/api/workspace", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ workspaceId: wsId, action }),
        });
        if (!res.ok) return;
        const json = (await res.json()) as {
          storageMode?: "supabase" | "local";
          state?: HrAppState | null;
        };
        if (json.storageMode === "supabase" && json.state && mutationPendingRef.current === 1) {
          setState(json.state);
          storeInstance.saveState(json.state);
        }
      } catch {
        // Keep optimistic local copy if offline
      } finally {
        mutationPendingRef.current = Math.max(0, mutationPendingRef.current - 1);
      }
    },
    []
  );

  useEffect(() => {
    let active = true;
    const ws = readWorkspaceIdFromUrl();

    queueMicrotask(() => {
      if (!active) return;
      setWorkspaceId(ws);
      try {
        const localLoaded = storeInstance.loadState();
        setState(localLoaded);
        const rawSettings = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
        if (rawSettings) {
          const parsed = JSON.parse(rawSettings) as Partial<AiSettings>;
          setSettings({
            provider: parsed.provider ?? "auto",
            apiKey: parsed.apiKey ?? "",
            model: parsed.model ?? "",
            webhookUrl: parsed.webhookUrl ?? "",
          });
        }
      } catch {
        // keep defaults
      }
    });

    (async () => {
      try {
        const [healthRes, wsRes] = await Promise.all([
          fetch("/api/health", { cache: "no-store" }),
          fetch(`/api/workspace?ws=${encodeURIComponent(ws)}`, { cache: "no-store" }),
        ]);

        if (!active) return;

        if (healthRes.ok) {
          const h = (await healthRes.json()) as {
            configuredServerProviders?: string[];
            storageMode?: "supabase" | "local";
            telegramConfigured?: boolean;
            webhookConfigured?: boolean;
          };
          setServerProviders(h.configuredServerProviders ?? []);
          setTelegramConfigured(Boolean(h.telegramConfigured));
          setWebhookConfigured(Boolean(h.webhookConfigured));
          if (h.storageMode) {
            storageModeRef.current = h.storageMode;
            setStorageMode(h.storageMode);
          }
        }

        if (wsRes.ok) {
          const w = (await wsRes.json()) as {
            storageMode?: "supabase" | "local";
            state?: HrAppState | null;
          };
          if (w.storageMode === "supabase" && w.state) {
            storageModeRef.current = "supabase";
            setStorageMode("supabase");
            setState(w.state);
            storeInstance.saveState(w.state);
          }
        }
      } catch {
        // Local sandbox fallback
      } finally {
        if (active) setHydrated(true);
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  // Multi-device live sync polling when Supabase Cloud mode is active
  useEffect(() => {
    if (storageMode !== "supabase") return;

    const refresh = async () => {
      if (mutationPendingRef.current > 0) return;
      try {
        const res = await fetch(`/api/workspace?ws=${encodeURIComponent(workspaceId)}`, {
          cache: "no-store",
        });
        if (!res.ok || mutationPendingRef.current > 0) return;
        const json = (await res.json()) as { state?: HrAppState | null };
        if (json.state) {
          setState(json.state);
          storeInstance.saveState(json.state);
        }
      } catch {
        // ignore transient polling failures
      }
    };

    const timer = setInterval(refresh, 6000);
    window.addEventListener("focus", refresh);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", refresh);
    };
  }, [storageMode, workspaceId]);

  const setLocale = useCallback(
    (locale: Locale) => {
      persistLocal((prev) => ({ ...prev, locale }));
      void syncRemote(workspaceId, { type: "set_locale", locale });
    },
    [persistLocal, syncRemote, workspaceId]
  );

  const resetDemo = useCallback(async () => {
    const fresh = storeInstance.resetState();
    const targetLocale = state.locale;
    setState({ ...fresh, locale: targetLocale });
    storeInstance.saveState({ ...fresh, locale: targetLocale });
    await syncRemote(workspaceId, { type: "reset", locale: targetLocale });
  }, [state.locale, syncRemote, workspaceId]);

  const updateSettings = useCallback(
    async (nextSettings: AiSettings, policyPatch?: Partial<CompanyPolicy>) => {
      setSettings(nextSettings);
      if (typeof window !== "undefined") {
        window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(nextSettings));
      }
      if (policyPatch) {
        persistLocal((prev) => ({
          ...prev,
          policy: {
            ...prev.policy,
            ...policyPatch,
          },
        }));
        await syncRemote(workspaceId, { type: "update_policy", policyPatch });
      }
    },
    [persistLocal, syncRemote, workspaceId]
  );

  const getAiHeaders = useCallback(
    (includeJsonContentType = true): Record<string, string> => {
      const headers: Record<string, string> = {
        "x-hr-ai-provider": settings.provider,
      };
      if (includeJsonContentType) {
        headers["Content-Type"] = "application/json";
      }
      if (settings.apiKey.trim()) {
        headers["x-hr-ai-key"] = settings.apiKey.trim();
      }
      if (settings.model.trim()) {
        headers["x-hr-ai-model"] = settings.model.trim();
      }
      return headers;
    },
    [settings]
  );

  const dismissToast = useCallback((id: string) => {
    const existingTimer = toastTimersRef.current.get(id);
    if (existingTimer) {
      clearTimeout(existingTimer);
      toastTimersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (toast: Omit<AppToast, "id">) => {
      const id = makeId("toast");
      setToasts((prev) => [...prev.slice(-2), { ...toast, id }]);
      const timer = setTimeout(() => {
        toastTimersRef.current.delete(id);
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4500);
      toastTimersRef.current.set(id, timer);
    },
    []
  );

  const dismissRateLimit = useCallback(() => {
    if (rateLimitTimerRef.current) {
      clearTimeout(rateLimitTimerRef.current);
      rateLimitTimerRef.current = null;
    }
    setLastRateLimit(null);
  }, []);

  const notifyRateLimit = useCallback(
    (limited?: boolean, info?: RateLimitInfo, noticeReason?: AiNoticeReason) => {
      if (rateLimitTimerRef.current) {
        clearTimeout(rateLimitTimerRef.current);
        rateLimitTimerRef.current = null;
      }

      if (noticeReason && (!info || info.allowed) && !limited) {
        setLastRateLimit({
          allowed: true,
          remaining2m: info?.remaining2m ?? 0,
          remainingDay: info?.remainingDay ?? 0,
          resetSeconds: 15,
          noticeReason,
          hasCountdown: false,
          expiresAtMs: Date.now() + 15_000,
        });
        rateLimitTimerRef.current = setTimeout(() => {
          setLastRateLimit(null);
          rateLimitTimerRef.current = null;
        }, 15_000);
        return;
      }

      if (info && info.allowed && !limited && !noticeReason) {
        setLastRateLimit(null);
        return;
      }

      const effective: RateLimitInfo | null = info && !info.allowed
        ? info
        : limited
          ? {
              allowed: false,
              remaining2m: 0,
              remainingDay: 0,
              resetSeconds: 60,
              limitReason: "2m_burst",
            }
          : null;

      if (!effective) return;

      const resolvedReason: AiNoticeReason =
        noticeReason ??
        (effective.limitReason === "daily_cap" ? "rate_limit_daily" : "rate_limit_2m");
      const resetMs = Math.min(180_000, Math.max(5_000, effective.resetSeconds * 1000));
      setLastRateLimit({
        ...effective,
        noticeReason: resolvedReason,
        hasCountdown: true,
        expiresAtMs: Date.now() + effective.resetSeconds * 1000,
      });
      rateLimitTimerRef.current = setTimeout(() => {
        setLastRateLimit(null);
        rateLimitTimerRef.current = null;
      }, resetMs);
    },
    []
  );

  const prepareOutboxMessage = useCallback(
    async (
      msg: Omit<OutboxMessage, "id" | "timestamp" | "deliveryStatus">
    ): Promise<OutboxMessage> => {
      const event: OutboxMessage = {
        ...msg,
        id: makeId("out"),
        timestamp: new Date().toISOString(),
        deliveryStatus: "logged_local",
      };

      const shouldDispatch =
        Boolean(settings.webhookUrl.trim()) || telegramConfigured || webhookConfigured;

      if (shouldDispatch) {
        try {
          const res = await fetch("/api/webhooks/dispatch", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              webhookUrl: settings.webhookUrl.trim() || undefined,
              event,
            }),
          });
          const data = (await res.json()) as {
            deliveryStatus?: "logged_local" | "delivered" | "failed";
            statusCode?: number;
          };
          if (data.deliveryStatus) {
            event.deliveryStatus = data.deliveryStatus;
            event.webhookStatusCode = data.statusCode;
          }
        } catch {
          event.deliveryStatus = "failed";
        }
      }

      return event;
    },
    [settings.webhookUrl, telegramConfigured, webhookConfigured]
  );

  const dispatchOutbox = useCallback(
    async (msg: Omit<OutboxMessage, "id" | "timestamp" | "deliveryStatus">) => {
      const event = await prepareOutboxMessage(msg);
      persistLocal((prev) => ({
        ...prev,
        outbox: [event, ...prev.outbox],
      }));
      await syncRemote(workspaceId, { type: "append_outbox", message: event });
    },
    [persistLocal, prepareOutboxMessage, syncRemote, workspaceId]
  );

  const recordAudit = useCallback(
    (event: Omit<AuditEvent, "id" | "timestamp">) => {
      const fullEvent: AuditEvent = {
        ...event,
        id: makeId("aud"),
        timestamp: new Date().toISOString(),
      };
      persistLocal((prev) => ({
        ...prev,
        auditLog: [fullEvent, ...prev.auditLog],
        metrics: {
          automatedTasksCount:
            prev.metrics.automatedTasksCount + (event.actor === "AI_AUTOPILOT" ? 1 : 0),
          minutesSavedTotal: prev.metrics.minutesSavedTotal + event.minutesSaved,
        },
      }));
      void syncRemote(workspaceId, { type: "append_audit", event: fullEvent });
    },
    [persistLocal, syncRemote, workspaceId]
  );

  const approveOnboarding = useCallback(
    async (params: { employee: Employee; approvedBy: string; aiEngine: string }) => {
      const { employee, approvedBy, aiEngine } = params;
      const now = new Date().toISOString();

      const aiAudit: AuditEvent = {
        id: makeId("aud"),
        timestamp: now,
        actor: "AI_AUTOPILOT",
        actorName: `HR Autopilot (${formatEngineLabel(aiEngine, "ro")})`,
        workflow: "onboarding",
        summaryEn: `Extracted CV profile for ${employee.fullName} (${employee.role}, ${employee.monthlySalaryEur} EUR), drafted Offer Letter, and queued IT accounts.`,
        summaryRo: `Extras profil CV pentru ${employee.fullName} (${employee.role}, ${employee.monthlySalaryEur} EUR), redactat oferta de angajare și programat conturile IT.`,
        minutesSaved: 75,
      };

      const humanAudit: AuditEvent = {
        id: makeId("aud"),
        timestamp: now,
        actor: "HUMAN_APPROVED",
        actorName: approvedBy,
        workflow: "onboarding",
        summaryEn: `Approved hiring offer and launched onboarding for ${employee.fullName} starting ${employee.startDate}.`,
        summaryRo: `Aprobat oferta de angajare și lansat onboarding-ul pentru ${employee.fullName} cu început din ${employee.startDate}.`,
        minutesSaved: 15,
      };

      const [slackMsg, emailMsg] = await Promise.all([
        prepareOutboxMessage({
          channel: "slack",
          recipient: "#general",
          subject: `Welcome ${employee.fullName} to ${employee.department}`,
          subjectRo: `Bun venit ${employee.fullName} în echipa ${employee.department}`,
          bodyPreview: `Offer approved by ${approvedBy}. Start date ${employee.startDate}. IT provisioning queued for ${employee.email}.`,
          bodyPreviewRo: `Ofertă aprobată de ${approvedBy}. Data de început ${employee.startDate}. Configurarea IT a fost programată pentru ${employee.email}.`,
          payloadJson: {
            channel: "#general",
            employee: employee.fullName,
            role: employee.role,
            department: employee.department,
            startDate: employee.startDate,
            provisionedEmail: employee.email,
          },
          workflow: "onboarding",
        }),
        prepareOutboxMessage({
          channel: "email",
          recipient: employee.email,
          subject: `Welcome to NordicSoft Operations - Offer & Day-1 Onboarding Pack`,
          subjectRo: `Bun venit la NordicSoft Operations - Ofertă și Pachet Ziua 1`,
          bodyPreview:
            employee.hardware.length > 0
              ? `Your ${employee.contractType} offer (${employee.monthlySalaryEur} EUR/mo) has been approved. Accounts & ${employee.hardware[0].name} provisioning started.`
              : `Your ${employee.contractType} offer (${employee.monthlySalaryEur} EUR/mo) has been approved. Corporate accounts & remote access provisioning started.`,
          bodyPreviewRo:
            employee.hardware.length > 0
              ? `Oferta ta (${employee.contractType}, ${employee.monthlySalaryEur} EUR/lună) a fost aprobată. Configurarea conturilor și a echipamentului ${employee.hardware[0].name} a pornit.`
              : `Oferta ta (${employee.contractType}, ${employee.monthlySalaryEur} EUR/lună) a fost aprobată. Configurarea conturilor și a accesului remote a pornit.`,
          payloadJson: {
            to: employee.email,
            salaryEur: employee.monthlySalaryEur,
            startDate: employee.startDate,
            probationEndDate: employee.probationEndDate,
          },
          workflow: "onboarding",
        }),
      ]);

      persistLocal((prev) => {
        const withEmp = applyCreateEmployee(prev, employee);
        return {
          ...withEmp,
          auditLog: [humanAudit, aiAudit, ...withEmp.auditLog],
          outbox: [emailMsg, slackMsg, ...withEmp.outbox],
          metrics: {
            automatedTasksCount: withEmp.metrics.automatedTasksCount + 4,
            minutesSavedTotal: withEmp.metrics.minutesSavedTotal + 90,
          },
        };
      });

      await syncRemote(workspaceId, {
        type: "create_employee",
        employee,
        auditEvents: [humanAudit, aiAudit],
        outboxMessages: [emailMsg, slackMsg],
      });
    },
    [persistLocal, prepareOutboxMessage, syncRemote, workspaceId]
  );

  const addEmployee = useCallback(
    async (employee: Employee, addedBy: string) => {
      const auditEvent: AuditEvent = {
        id: makeId("aud"),
        timestamp: new Date().toISOString(),
        actor: "HUMAN_APPROVED",
        actorName: addedBy,
        workflow: "system",
        summaryEn: `Added employee ${employee.fullName} (${employee.role}, ${employee.department}) to directory.`,
        summaryRo: `Adăugat angajatul ${employee.fullName} (${employee.role}, ${employee.department}) în director.`,
        minutesSaved: 10,
      };

      persistLocal((prev) => {
        const withEmp = applyCreateEmployee(prev, employee);
        return {
          ...withEmp,
          auditLog: [auditEvent, ...withEmp.auditLog],
          metrics: {
            automatedTasksCount: withEmp.metrics.automatedTasksCount + 1,
            minutesSavedTotal: withEmp.metrics.minutesSavedTotal + 10,
          },
        };
      });

      await syncRemote(workspaceId, {
        type: "create_employee",
        employee,
        auditEvents: [auditEvent],
        outboxMessages: [],
      });
    },
    [persistLocal, syncRemote, workspaceId]
  );

  const updateEmployee = useCallback(
    async (params: { employee: Employee; updatedBy: string }) => {
      const { employee, updatedBy } = params;
      const auditEvent: AuditEvent = {
        id: makeId("aud"),
        timestamp: new Date().toISOString(),
        actor: "HUMAN_APPROVED",
        actorName: updatedBy,
        workflow: "system",
        summaryEn: `Updated employee record for ${employee.fullName} (${employee.role}, ${employee.monthlySalaryEur} EUR, leave balance ${employee.annualLeaveRemaining}d).`,
        summaryRo: `Actualizat fișa pentru ${employee.fullName} (${employee.role}, ${employee.monthlySalaryEur} EUR, sold concediu ${employee.annualLeaveRemaining}z).`,
        minutesSaved: 5,
      };

      persistLocal((prev) => {
        const next = applyUpdateEmployee(prev, employee);
        return {
          ...next,
          auditLog: [auditEvent, ...next.auditLog],
          metrics: {
            ...next.metrics,
            minutesSavedTotal: next.metrics.minutesSavedTotal + 5,
          },
        };
      });

      await syncRemote(workspaceId, {
        type: "update_employee",
        employee,
        auditEvent,
      });
    },
    [persistLocal, syncRemote, workspaceId]
  );

  const submitLeave = useCallback(
    async (request: LeaveRequest) => {
      const now = new Date().toISOString();
      const aiAudit: AuditEvent = {
        id: makeId("aud"),
        timestamp: now,
        actor: "AI_AUTOPILOT",
        actorName: "HR Autopilot Leave Engine",
        workflow: "leave",
        summaryEn: `Evaluated ${request.employeeName} leave (${request.startDate} to ${request.endDate}, ${request.businessDays} business days): ${formatVerdictLabel(request.verdict, "en")} (${request.coveragePercent}% dept coverage).`,
        summaryRo: `Evaluat cererea ${request.employeeName} (${request.startDate} - ${request.endDate}, ${request.businessDays} zile lucrătoare): ${formatVerdictLabel(request.verdict, "ro")} (acoperire ${request.coveragePercent}%).`,
        minutesSaved: 15,
      };

      const slackMsg = await prepareOutboxMessage({
        channel: "slack",
        recipient:
          request.department === "Engineering"
            ? "#engineering-approvals"
            : request.department === "Sales & Growth"
              ? "#sales-approvals"
              : "#ops-approvals",
        subject: `Leave Request: ${request.employeeName} (${request.startDate} - ${request.endDate})`,
        subjectRo: `Cerere concediu: ${request.employeeName} (${request.startDate} - ${request.endDate})`,
        bodyPreview: `Verdict: ${formatVerdictLabel(request.verdict, "en")}. Coverage: ${request.coveragePercent}%. Overlaps: ${request.overlappingEmployeeNames.join(", ") || "None"}.`,
        bodyPreviewRo: `Verdict: ${formatVerdictLabel(request.verdict, "ro")}. Acoperire echipă: ${request.coveragePercent}%. Suprapuneri: ${request.overlappingEmployeeNames.join(", ") || "Niciuna"}.`,
        payloadJson: {
          requestId: request.id,
          employee: request.employeeName,
          verdict: request.verdict,
          coveragePercent: request.coveragePercent,
          overlaps: request.overlappingEmployeeNames,
        },
        workflow: "leave",
      });

      persistLocal((prev) => {
        const next = applySubmitLeaveRequest(prev, request);
        return {
          ...next,
          auditLog: [aiAudit, ...next.auditLog],
          outbox: [slackMsg, ...next.outbox],
          metrics: {
            automatedTasksCount: next.metrics.automatedTasksCount + 1,
            minutesSavedTotal: next.metrics.minutesSavedTotal + 15,
          },
        };
      });

      await syncRemote(workspaceId, {
        type: "submit_leave",
        request,
        auditEvent: aiAudit,
        outboxMessages: [slackMsg],
      });
    },
    [persistLocal, prepareOutboxMessage, syncRemote, workspaceId]
  );

  const decideLeave = useCallback(
    async (params: {
      requestId: string;
      decision: "approved" | "rejected";
      decidedBy: string;
      decisionNote?: string;
    }) => {
      const { requestId, decision, decidedBy, decisionNote } = params;
      const target = state.leaveRequests.find((r) => r.id === requestId);
      if (!target) return;

      const emp = state.employees.find((e) => e.id === target.employeeId);
      const now = new Date().toISOString();

      const audit: AuditEvent = {
        id: makeId("aud"),
        timestamp: now,
        actor: decision === "approved" ? "HUMAN_APPROVED" : "HUMAN_REJECTED",
        actorName: decidedBy,
        workflow: "leave",
        summaryEn:
          decision === "approved"
            ? `Approved ${target.employeeName} leave (${target.startDate} to ${target.endDate}, ${target.businessDays} business days).`
            : `Rejected ${target.employeeName} leave (${target.startDate} to ${target.endDate})${decisionNote ? `: ${decisionNote}` : "."}`,
        summaryRo:
          decision === "approved"
            ? `Aprobat concediul pentru ${target.employeeName} (${target.startDate} - ${target.endDate}, ${target.businessDays} zile lucrătoare).`
            : `Respins concediul pentru ${target.employeeName} (${target.startDate} - ${target.endDate})${decisionNote ? `: ${decisionNote}` : "."}`,
        minutesSaved: 10,
      };

      const emailMsg = await prepareOutboxMessage({
        channel: "email",
        recipient: emp?.email ?? `${target.employeeName}@nordicsoft.md`,
        subject:
          decision === "approved"
            ? `Leave Approved: ${target.startDate} to ${target.endDate}`
            : `Leave Update: Alternative Dates Suggested`,
        subjectRo:
          decision === "approved"
            ? `Concediu aprobat: ${target.startDate} - ${target.endDate}`
            : `Actualizare concediu: date alternative propuse`,
        bodyPreview:
          decision === "approved"
            ? `Approved by ${decidedBy}. ${target.businessDays} business days deducted. Calendar invite (.ics) ready.`
            : decisionNote ?? `Declined by ${decidedBy} due to team coverage conflict.`,
        bodyPreviewRo:
          decision === "approved"
            ? `Aprobat de ${decidedBy}. ${target.businessDays} zile lucrătoare scăzute din sold. Invitația (.ics) este pregătită.`
            : decisionNote ?? `Respins de ${decidedBy} din cauza suprapunerii din departament.`,
        payloadJson: {
          requestId,
          decision,
          decidedBy,
          dates: `${target.startDate}..${target.endDate}`,
          note: decisionNote,
        },
        workflow: "leave",
      });

      persistLocal((prev) => {
        const next = applyDecideLeaveRequest(prev, requestId, decision, decidedBy, decisionNote);
        return {
          ...next,
          auditLog: [audit, ...next.auditLog],
          outbox: [emailMsg, ...next.outbox],
          metrics: {
            automatedTasksCount: next.metrics.automatedTasksCount + 1,
            minutesSavedTotal: next.metrics.minutesSavedTotal + 10,
          },
        };
      });

      await syncRemote(workspaceId, {
        type: "decide_leave",
        requestId,
        decision,
        decidedBy,
        decisionNote,
        auditEvent: audit,
        outboxMessages: [emailMsg],
      });
    },
    [persistLocal, prepareOutboxMessage, state.employees, state.leaveRequests, syncRemote, workspaceId]
  );

  const finalizeOffboarding = useCallback(
    async (params: {
      employee: Employee;
      reason: TerminationReason;
      lastWorkingDay: string;
      liquidation: LiquidationResult;
      finalizedBy: string;
    }) => {
      const { employee, reason, lastWorkingDay, liquidation, finalizedBy } = params;
      const now = new Date().toISOString();

      const aiAudit: AuditEvent = {
        id: makeId("aud"),
        timestamp: now,
        actor: "AI_AUTOPILOT",
        actorName: "HR Autopilot Offboarding Engine",
        workflow: "offboarding",
        summaryEn: `Calculated liquidation for ${employee.fullName}: ${liquidation.unusedLeaveDays} unused leave days (${liquidation.unusedLeavePayoutEur.toFixed(2)} EUR) + final salary = ${liquidation.totalSettlementEur.toFixed(2)} EUR. Scheduled 18:00 IT revocations.`,
        summaryRo: `Calculat lichidarea pentru ${employee.fullName}: ${liquidation.unusedLeaveDays} zile concediu nefolosite (${liquidation.unusedLeavePayoutEur.toFixed(2)} EUR) + salariu final = ${liquidation.totalSettlementEur.toFixed(2)} EUR. Programat revocările IT la 18:00.`,
        minutesSaved: 50,
      };

      const humanAudit: AuditEvent = {
        id: makeId("aud"),
        timestamp: now,
        actor: "HUMAN_APPROVED",
        actorName: finalizedBy,
        workflow: "offboarding",
        summaryEn: `Verified hardware return (${employee.hardware.map((h) => h.name).join(", ")}) and finalized offboarding for ${employee.fullName} (last day ${lastWorkingDay}).`,
        summaryRo: `Confirmat predarea echipamentelor (${employee.hardware.map((h) => h.name).join(", ")}) și finalizat plecarea pentru ${employee.fullName} (ultima zi ${lastWorkingDay}).`,
        minutesSaved: 15,
      };

      const [revokeMsg, financeMsg] = await Promise.all([
        prepareOutboxMessage({
          channel: "webhook",
          recipient: "it-security-sso-webhook",
          subject: `Schedule 18:00 Access Revocation: ${employee.email}`,
          subjectRo: `Programare revocare accese la 18:00: ${employee.email}`,
          bodyPreview: `Suspend Google Workspace SSO and revoke tokens for ${employee.tools.join(", ")} on ${lastWorkingDay} 18:00.`,
          bodyPreviewRo: `Suspendare SSO Google Workspace și revocare tokenuri (${employee.tools.join(", ")}) pe ${lastWorkingDay} la 18:00.`,
          payloadJson: {
            event: "employee.offboarding.revoke",
            employeeId: employee.id,
            email: employee.email,
            revokeAt: `${lastWorkingDay}T18:00:00Z`,
            systems: employee.tools,
          },
          workflow: "offboarding",
        }),
        prepareOutboxMessage({
          channel: "email",
          recipient: "sergiu.lungu@nordicsoft.md",
          subject: `Final Liquidation Summary: ${employee.fullName} (${liquidation.totalSettlementEur.toFixed(2)} EUR)`,
          subjectRo: `Rezumat lichidare finală: ${employee.fullName} (${liquidation.totalSettlementEur.toFixed(2)} EUR)`,
          bodyPreview: `Reason: ${reason}. Unused leave payout: ${liquidation.unusedLeavePayoutEur.toFixed(2)} EUR. Final month salary: ${liquidation.finalMonthSalaryEur.toFixed(2)} EUR.`,
          bodyPreviewRo: `Motiv: ${reason === "resignation" ? "demisie" : reason === "mutual_agreement" ? "acordul părților" : "expirare contract"}. Compensație concediu nefolosit: ${liquidation.unusedLeavePayoutEur.toFixed(2)} EUR. Salariu ultima lună: ${liquidation.finalMonthSalaryEur.toFixed(2)} EUR.`,
          payloadJson: {
            employee: employee.fullName,
            reason,
            lastWorkingDay,
            unusedLeaveDays: liquidation.unusedLeaveDays,
            unusedLeavePayoutEur: liquidation.unusedLeavePayoutEur,
            finalMonthSalaryEur: liquidation.finalMonthSalaryEur,
            totalSettlementEur: liquidation.totalSettlementEur,
          },
          workflow: "offboarding",
        }),
      ]);

      persistLocal((prev) => {
        const next = applyCompleteOffboarding(
          prev,
          employee.id,
          reason,
          lastWorkingDay,
          liquidation
        );
        return {
          ...next,
          auditLog: [humanAudit, aiAudit, ...next.auditLog],
          outbox: [financeMsg, revokeMsg, ...next.outbox],
          metrics: {
            automatedTasksCount: next.metrics.automatedTasksCount + 3,
            minutesSavedTotal: next.metrics.minutesSavedTotal + 65,
          },
        };
      });

      await syncRemote(workspaceId, {
        type: "complete_offboarding",
        employeeId: employee.id,
        reason,
        lastWorkingDay,
        liquidation,
        auditEvents: [humanAudit, aiAudit],
        outboxMessages: [financeMsg, revokeMsg],
      });
    },
    [persistLocal, prepareOutboxMessage, syncRemote, workspaceId]
  );

  const completeMilestone = useCallback(
    (employeeId: string, milestoneId: string) => {
      const emp = state.employees.find((e) => e.id === employeeId);
      const ms = emp?.probationMilestones.find((m) => m.id === milestoneId);
      if (!emp || !ms || ms.completed) return;

      const audit: AuditEvent = {
        id: makeId("aud"),
        timestamp: new Date().toISOString(),
        actor: "HUMAN_APPROVED",
        actorName: emp.managerName ?? "Operations Manager",
        workflow: "onboarding",
        summaryEn: `Completed Day-${ms.day} probation milestone for ${emp.fullName}.`,
        summaryRo: `Finalizată evaluarea de probă din Ziua ${ms.day} pentru ${emp.fullName}.`,
        minutesSaved: 10,
      };

      persistLocal((prev) => {
        const next = applyCompleteProbationMilestone(prev, employeeId, milestoneId);
        return {
          ...next,
          auditLog: [audit, ...next.auditLog],
          metrics: {
            automatedTasksCount: next.metrics.automatedTasksCount + 1,
            minutesSavedTotal: next.metrics.minutesSavedTotal + 10,
          },
        };
      });

      void syncRemote(workspaceId, {
        type: "complete_milestone",
        employeeId,
        milestoneId,
        auditEvent: audit,
      });
    },
    [persistLocal, state.employees, syncRemote, workspaceId]
  );

  const dict = useMemo(() => getDictionary(state.locale), [state.locale]);

  const value = useMemo<HrContextValue>(
    () => ({
      state,
      hydrated,
      storageMode,
      workspaceId,
      serverProviders,
      telegramConfigured,
      lastRateLimit,
      toasts,
      dict,
      settings,
      setLocale,
      resetDemo,
      updateSettings,
      getAiHeaders,
      pushToast,
      dismissToast,
      notifyRateLimit,
      dismissRateLimit,
      dispatchOutbox,
      recordAudit,
      approveOnboarding,
      addEmployee,
      updateEmployee,
      submitLeave,
      decideLeave,
      finalizeOffboarding,
      completeMilestone,
    }),
    [
      state,
      hydrated,
      storageMode,
      workspaceId,
      serverProviders,
      telegramConfigured,
      lastRateLimit,
      toasts,
      dict,
      settings,
      setLocale,
      resetDemo,
      updateSettings,
      getAiHeaders,
      pushToast,
      dismissToast,
      notifyRateLimit,
      dismissRateLimit,
      dispatchOutbox,
      recordAudit,
      approveOnboarding,
      addEmployee,
      updateEmployee,
      submitLeave,
      decideLeave,
      finalizeOffboarding,
      completeMilestone,
    ]
  );

  return <HrContext.Provider value={value}>{children}</HrContext.Provider>;
}

export function useHr(): HrContextValue {
  const ctx = useContext(HrContext);
  if (!ctx) {
    throw new Error("useHr must be used inside <HrProvider>");
  }
  return ctx;
}
