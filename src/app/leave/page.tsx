"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  Calendar as CalendarIcon,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  Loader2,
  Send,
  Sparkles,
  User,
  Users,
} from "lucide-react";
import { LEAVE_PRESETS } from "@/lib/data/seed";
import { evaluateLeaveRequest, LeaveEvaluationResult } from "@/lib/domain/leave-engine";
import { buildLeaveIcsContent, resolveDepartmentApprover } from "@/lib/domain/workflows";
import { addBusinessDays, parseIsoDate } from "@/lib/domain/calendar";
import { RateLimitInfo } from "@/lib/ai/rate-limit";
import { formatLeaveReason, humanizeEnumTokens } from "@/lib/i18n/labels";
import { useHr } from "@/lib/storage/store";
import {
  AiNoticeReason,
  Department,
  LeaveRequest,
  LeaveType,
  ParsedLeaveInput,
} from "@/lib/storage/types";
import { downloadTextFile } from "@/lib/utils/download";
import { ActionLoader } from "@/components/shared/ActionLoader";
import { HitlBadge } from "@/components/shared/HitlBadge";

function shiftYearMonth(anchor: { year: number; month: number }, deltaMonths: number) {
  const idx = anchor.year * 12 + (anchor.month - 1) + deltaMonths;
  return {
    year: Math.floor(idx / 12),
    month: ((idx % 12) + 12) % 12 + 1,
  };
}

function monthBounds(year: number, month1: number) {
  const mStr = String(month1).padStart(2, "0");
  const lastDay = new Date(Date.UTC(year, month1, 0)).getUTCDate();
  return {
    startIso: `${year}-${mStr}-01`,
    endIso: `${year}-${mStr}-${String(lastDay).padStart(2, "0")}`,
    days: lastDay,
  };
}

function capitalizeWord(str: string): string {
  return str ? str.charAt(0).toUpperCase() + str.slice(1) : str;
}

export default function LeavePage() {
  const { state, dict, getAiHeaders, notifyRateLimit, submitLeave, decideLeave, pushToast } =
    useHr();

  const activeEmployees = useMemo(
    () => state.employees.filter((e) => e.status === "active" || e.status === "onboarding"),
    [state.employees]
  );

  const [mode, setMode] = useState<"manager" | "employee">("manager");
  const [entryMode, setEntryMode] = useState<"natural" | "manual">("natural");
  const [selectedEmpId, setSelectedEmpId] = useState("emp-3"); // Vladislav Rusu
  const [rawInputOverride, setRawInputOverride] = useState<string | null>(null);
  const rawInput =
    rawInputOverride !== null
      ? rawInputOverride
      : state.locale === "ro"
        ? LEAVE_PRESETS[0].rawTextRo
        : LEAVE_PRESETS[0].rawTextEn;
  const [manualLeaveType, setManualLeaveType] = useState<LeaveType>("annual");
  const [manualStartDate, setManualStartDate] = useState("2026-08-10");
  const [manualEndDate, setManualEndDate] = useState("2026-08-14");
  const [manualReason, setManualReason] = useState("");
  const [windowAnchor, setWindowAnchor] = useState({ year: 2026, month: 8 });
  const [checking, setChecking] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [decidingId, setDecidingId] = useState<string | null>(null);
  const [parsedInput, setParsedInput] = useState<ParsedLeaveInput | null>(null);
  const [evaluation, setEvaluation] = useState<LeaveEvaluationResult | null>(null);
  const [queueFilter, setQueueFilter] = useState<"all" | "pending">("all");
  const [submittedNotice, setSubmittedNotice] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const selectedEmployee =
    activeEmployees.find((e) => e.id === selectedEmpId) ?? activeEmployees[0];

  const handleCheck = async () => {
    if (!selectedEmployee) return;
    if (entryMode === "natural" && rawInput.trim().length < 3) return;

    setSubmittedNotice(false);
    setErrorMsg(null);

    if (entryMode === "manual") {
      if (!manualStartDate || !manualEndDate || manualStartDate > manualEndDate) {
        const msg =
          state.locale === "ro"
            ? "Data de sfârșit trebuie să fie după data de început."
            : "End date must be on or after start date.";
        setErrorMsg(msg);
        pushToast({ tone: "error", title: msg });
        return;
      }
      const parsed: ParsedLeaveInput = {
        startDate: manualStartDate,
        endDate: manualEndDate,
        leaveType: manualLeaveType,
        reason:
          manualReason.trim() ||
          (manualLeaveType === "medical"
            ? state.locale === "ro"
              ? "Concediu medical"
              : "Medical leave"
            : manualLeaveType === "unpaid"
              ? state.locale === "ro"
                ? "Concediu neplătit"
                : "Unpaid leave"
              : state.locale === "ro"
                ? "Concediu anual"
                : "Annual leave"),
      };
      setParsedInput(parsed);
      const evalRes = evaluateLeaveRequest({
        employee: selectedEmployee,
        startDate: parsed.startDate,
        endDate: parsed.endDate,
        leaveType: parsed.leaveType,
        employees: state.employees,
        leaveRequests: state.leaveRequests,
        policy: state.policy,
      });
      setEvaluation(evalRes);
      pushToast({
        tone: evalRes.verdict === "AUTO_ELIGIBLE" ? "success" : "warning",
        title:
          evalRes.verdict === "AUTO_ELIGIBLE"
            ? dict.feedback.leaveCheckedAuto
            : dict.feedback.leaveCheckedReview,
        description: `${parsed.startDate} .. ${parsed.endDate} · ${evalRes.coveragePercent}%`,
      });
      return;
    }

    setChecking(true);

    try {
      const res = await fetch("/api/ai/parse-leave", {
        method: "POST",
        headers: getAiHeaders(),
        body: JSON.stringify({ rawText: rawInput }),
      });
      const json = (await res.json()) as {
        data?: ParsedLeaveInput;
        rateLimited?: boolean;
        rateLimitInfo?: RateLimitInfo;
        noticeReason?: AiNoticeReason;
        error?: string;
      };
      notifyRateLimit(json.rateLimited, json.rateLimitInfo, json.noticeReason);
      if (!res.ok || !json.data) {
        const msg = json.error ?? "Failed to parse leave request.";
        setErrorMsg(msg);
        pushToast({ tone: "error", title: msg });
        return;
      }

      setParsedInput(json.data);
      const evalRes = evaluateLeaveRequest({
        employee: selectedEmployee,
        startDate: json.data.startDate,
        endDate: json.data.endDate,
        leaveType: json.data.leaveType,
        employees: state.employees,
        leaveRequests: state.leaveRequests,
        policy: state.policy,
      });
      setEvaluation(evalRes);
      pushToast({
        tone: evalRes.verdict === "AUTO_ELIGIBLE" ? "success" : "warning",
        title:
          evalRes.verdict === "AUTO_ELIGIBLE"
            ? dict.feedback.leaveCheckedAuto
            : dict.feedback.leaveCheckedReview,
        description: `${json.data.startDate} .. ${json.data.endDate} · ${evalRes.coveragePercent}%`,
      });
    } catch {
      const msg = "Network error while evaluating leave request.";
      setErrorMsg(msg);
      pushToast({ tone: "error", title: msg });
    } finally {
      setChecking(false);
    }
  };

  const handleApplyAlternativeDates = (startDate: string, endDate: string) => {
    if (!selectedEmployee || !parsedInput) return;
    const nextParsed: ParsedLeaveInput = {
      ...parsedInput,
      startDate,
      endDate,
    };
    setParsedInput(nextParsed);
    setManualStartDate(startDate);
    setManualEndDate(endDate);
    setRawInputOverride(`${nextParsed.reason} (${startDate} - ${endDate})`);
    const evalRes = evaluateLeaveRequest({
      employee: selectedEmployee,
      startDate,
      endDate,
      leaveType: nextParsed.leaveType,
      employees: state.employees,
      leaveRequests: state.leaveRequests,
      policy: state.policy,
    });
    setEvaluation(evalRes);
    pushToast({
      tone: "info",
      title: dict.feedback.leaveAltApplied,
      description: `${startDate} .. ${endDate} · ${evalRes.coveragePercent}%`,
    });
  };

  const handleSwitchToUnpaid = () => {
    if (!selectedEmployee || !parsedInput) return;
    const nextParsed: ParsedLeaveInput = {
      ...parsedInput,
      leaveType: "unpaid",
    };
    setManualLeaveType("unpaid");
    setParsedInput(nextParsed);
    setRawInputOverride(
      `${nextParsed.reason} (${nextParsed.startDate} - ${nextParsed.endDate}, ${
        state.locale === "ro" ? "fără plată" : "unpaid"
      })`
    );
    const evalRes = evaluateLeaveRequest({
      employee: selectedEmployee,
      startDate: nextParsed.startDate,
      endDate: nextParsed.endDate,
      leaveType: "unpaid",
      employees: state.employees,
      leaveRequests: state.leaveRequests,
      policy: state.policy,
    });
    setEvaluation(evalRes);
    pushToast({
      tone: "info",
      title: dict.feedback.leaveUnpaidSwitched,
      description: `${nextParsed.startDate} .. ${nextParsed.endDate}`,
    });
  };

  const handleCapToPaidBalance = () => {
    if (!selectedEmployee || !parsedInput || !evaluation || evaluation.balanceBefore <= 0) {
      return;
    }
    const cappedEnd = addBusinessDays(parsedInput.startDate, evaluation.balanceBefore);
    const nextParsed: ParsedLeaveInput = {
      ...parsedInput,
      endDate: cappedEnd,
    };
    setManualStartDate(parsedInput.startDate);
    setManualEndDate(cappedEnd);
    setParsedInput(nextParsed);
    setRawInputOverride(`${nextParsed.reason} (${nextParsed.startDate} - ${cappedEnd})`);
    const evalRes = evaluateLeaveRequest({
      employee: selectedEmployee,
      startDate: nextParsed.startDate,
      endDate: cappedEnd,
      leaveType: nextParsed.leaveType,
      employees: state.employees,
      leaveRequests: state.leaveRequests,
      policy: state.policy,
    });
    setEvaluation(evalRes);
    pushToast({
      tone: "info",
      title: dict.feedback.leaveCappedToPaid,
      description: `${nextParsed.startDate} .. ${cappedEnd}`,
    });
  };

  const handleSubmitToQueue = async () => {
    if (!selectedEmployee || !parsedInput || !evaluation) return;
    setSubmitting(true);
    try {
      const isSlash = rawInput.trim().startsWith("/");
      const req: LeaveRequest = {
        id: `lv-${Date.now().toString(36)}`,
        employeeId: selectedEmployee.id,
        employeeName: selectedEmployee.fullName,
        department: selectedEmployee.department,
        leaveType: parsedInput.leaveType,
        startDate: parsedInput.startDate,
        endDate: parsedInput.endDate,
        businessDays: evaluation.businessDays,
        reason: parsedInput.reason,
        submittedVia: isSlash
          ? "slash_command"
          : mode === "employee"
            ? "employee_self_service"
            : "manager_console",
        status: "pending",
        verdict: evaluation.verdict,
        balanceBefore: evaluation.balanceBefore,
        balanceAfter: evaluation.balanceAfter,
        overlapCount: evaluation.overlapCount,
        overlappingEmployeeNames: evaluation.overlappingEmployeeNames,
        coveragePercent: evaluation.coveragePercent,
        suggestedDates: evaluation.suggestedDates,
        createdAt: new Date().toISOString(),
      };

      await submitLeave(req);
      setSubmittedNotice(true);
      pushToast({
        tone: "success",
        title: dict.feedback.leaveSubmittedSuccess,
        description: `${selectedEmployee.fullName} · ${req.startDate} .. ${req.endDate}`,
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDownloadIcs = (req: LeaveRequest) => {
    const ics = buildLeaveIcsContent(req, state.policy.companyName);
    const slug = req.employeeName.toLowerCase().replace(/\s+/g, "-");
    downloadTextFile(`leave-${slug}-${req.startDate}.ics`, ics, "text/calendar;charset=utf-8");
    pushToast({
      tone: "success",
      title: dict.feedback.icsDownloadedSuccess,
      description: `${req.employeeName} (${req.startDate})`,
    });
  };

  const filteredQueue = useMemo(() => {
    return state.leaveRequests.filter((r) =>
      queueFilter === "pending" ? r.status === "pending" : true
    );
  }, [state.leaveRequests, queueFilter]);

  const calendarWindow = useMemo(() => {
    const first = monthBounds(windowAnchor.year, windowAnchor.month);
    const nextYm = shiftYearMonth(windowAnchor, 1);
    const second = monthBounds(nextYm.year, nextYm.month);
    const localeCode = state.locale === "ro" ? "ro-RO" : "en-US";
    const fmt = new Intl.DateTimeFormat(localeCode, { month: "long", year: "numeric" });
    const firstDate = parseIsoDate(first.startIso);
    const secondDate = parseIsoDate(second.startIso);
    const totalDays = first.days + second.days;
    return {
      startIso: first.startIso,
      endIso: second.endIso,
      totalDays,
      dividerPct: ((first.days / totalDays) * 100).toFixed(1),
      firstLabel: capitalizeWord(fmt.format(firstDate)),
      secondLabel: capitalizeWord(fmt.format(secondDate)),
    };
  }, [windowAnchor, state.locale]);

  const timelineLeavesByDept = useMemo(() => {
    const groups: Record<Department, LeaveRequest[]> = {
      Engineering: [],
      "Sales & Growth": [],
      "Operations & Finance": [],
    };
    for (const req of state.leaveRequests) {
      if (req.status === "rejected") continue;
      if (req.endDate < calendarWindow.startIso || req.startDate > calendarWindow.endIso) continue;
      groups[req.department].push(req);
    }
    return groups;
  }, [state.leaveRequests, calendarWindow]);

  const outsideWindowLeaves = useMemo(() => {
    return state.leaveRequests.filter(
      (req) =>
        req.status !== "rejected" &&
        (req.endDate < calendarWindow.startIso || req.startDate > calendarWindow.endIso)
    );
  }, [state.leaveRequests, calendarWindow]);

  return (
    <div className="space-y-6">
      {/* Header + Mode Switch */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#0F172A]">
            {dict.leave.title}
          </h1>
          <p className="mt-1 text-sm text-[#475569] max-w-3xl">{dict.leave.subtitle}</p>
        </div>

        <div
          role="group"
          aria-label="Console mode"
          className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-slate-200 bg-white p-1 self-start max-w-full"
        >
          <button
            type="button"
            onClick={() => setMode("manager")}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 ${
              mode === "manager"
                ? "bg-[#2563EB] text-white"
                : "text-[#475569] hover:text-[#0F172A]"
            }`}
          >
            <Users className="h-3.5 w-3.5" />
            <span>{dict.leave.modeManager}</span>
          </button>
          <button
            type="button"
            onClick={() => setMode("employee")}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 ${
              mode === "employee"
                ? "bg-[#2563EB] text-white"
                : "text-[#475569] hover:text-[#0F172A]"
            }`}
          >
            <User className="h-3.5 w-3.5" />
            <span>{dict.leave.modeEmployee}</span>
          </button>
        </div>
      </div>

      {/* Natural Language Intake + Verification Card */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="ui-card rounded-xl p-5 space-y-4 lg:col-span-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-[#0F172A]">
              {mode === "employee" ? dict.leave.modeEmployee : dict.leave.modeManager}
            </h2>
            <HitlBadge variant="auto" />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="leave-employee-select"
              className="block text-xs font-medium text-[#0F172A]"
            >
              {dict.leave.employeeSelect}
            </label>
            <select
              id="leave-employee-select"
              value={selectedEmpId}
              onChange={(e) => {
                setSelectedEmpId(e.target.value);
                setEvaluation(null);
              }}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#0F172A]"
            >
              {activeEmployees.map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp.fullName} ({emp.department} · {emp.annualLeaveRemaining}{" "}
                  {dict.directory.daysUnit})
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-medium text-[#475569]">
              {dict.leave.presetsLabel}
            </p>
            <div className="flex flex-wrap gap-2">
              {LEAVE_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    const label = state.locale === "ro" ? preset.labelRo : preset.labelEn;
                    setSelectedEmpId(preset.employeeId);
                    setRawInputOverride(
                      state.locale === "ro" ? preset.rawTextRo : preset.rawTextEn
                    );
                    setEvaluation(null);
                    setSubmittedNotice(false);
                    pushToast({
                      tone: "info",
                      title: dict.feedback.leavePresetLoaded,
                      description: label,
                    });
                  }}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 ${
                    preset.kind === "conflict"
                      ? "border-amber-200 bg-[#FFFBEB] text-[#B45309] hover:bg-amber-100/70"
                      : "border-emerald-200 bg-[#ECFDF5] text-[#047857] hover:bg-emerald-100/70"
                  }`}
                >
                  {state.locale === "ro" ? preset.labelRo : preset.labelEn}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="leave-raw-input"
                className="block text-xs font-medium text-[#0F172A]"
              >
                {entryMode === "natural" ? dict.leave.inputLabel : dict.leave.leaveTypeLabel}
              </label>
              <button
                type="button"
                onClick={() =>
                  setEntryMode((m) => (m === "natural" ? "manual" : "natural"))
                }
                className="text-xs font-medium text-[#2563EB] hover:underline whitespace-nowrap shrink-0"
              >
                {entryMode === "natural"
                  ? dict.leave.manualEntryToggle
                  : dict.leave.naturalEntryToggle}
              </button>
            </div>

            {entryMode === "natural" ? (
              <textarea
                id="leave-raw-input"
                rows={3}
                maxLength={1000}
                value={rawInput}
                onChange={(e) => setRawInputOverride(e.target.value)}
                placeholder={dict.leave.inputPlaceholder}
                className="w-full rounded-lg border border-slate-300 bg-white p-3 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
            ) : (
              <div className="grid grid-cols-1 gap-3 rounded-lg border border-slate-200 bg-slate-50/70 p-3 sm:grid-cols-3">
                <div className="space-y-1">
                  <label htmlFor="leave-type-select" className="block text-[11px] font-medium text-[#475569]">
                    {dict.leave.leaveTypeLabel}
                  </label>
                  <select
                    id="leave-type-select"
                    value={manualLeaveType}
                    onChange={(e) => setManualLeaveType(e.target.value as LeaveType)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-[#0F172A]"
                  >
                    <option value="annual">{dict.leave.typeAnnual}</option>
                    <option value="medical">{dict.leave.typeSick}</option>
                    <option value="unpaid">{dict.leave.typeUnpaid}</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label htmlFor="leave-manual-start" className="block text-[11px] font-medium text-[#475569]">
                    {dict.leave.startDateLabel}
                  </label>
                  <input
                    id="leave-manual-start"
                    type="date"
                    value={manualStartDate}
                    onChange={(e) => setManualStartDate(e.target.value)}
                    className="font-mono-tabular w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-[#0F172A]"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="leave-manual-end" className="block text-[11px] font-medium text-[#475569]">
                    {dict.leave.endDateLabel}
                  </label>
                  <input
                    id="leave-manual-end"
                    type="date"
                    value={manualEndDate}
                    onChange={(e) => setManualEndDate(e.target.value)}
                    className="font-mono-tabular w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-[#0F172A]"
                  />
                </div>
                <div className="space-y-1 sm:col-span-3">
                  <label htmlFor="leave-manual-reason" className="block text-[11px] font-medium text-[#475569]">
                    {dict.leave.reasonLabel}
                  </label>
                  <input
                    id="leave-manual-reason"
                    type="text"
                    value={manualReason}
                    onChange={(e) => setManualReason(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-[#0F172A]"
                  />
                </div>
              </div>
            )}
          </div>

          {errorMsg && (
            <p className="rounded-lg border border-rose-200 bg-[#FFF1F2] px-3 py-2 text-xs text-[#BE123C]">
              {errorMsg}
            </p>
          )}

          <div className="flex justify-end">
            <button
              type="button"
              disabled={checking || (entryMode === "natural" && rawInput.trim().length < 3)}
              onClick={handleCheck}
              className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50 active:scale-[0.98] whitespace-nowrap shrink-0"
            >
              {checking ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4" />
              )}
              <span>{checking ? dict.leave.checkingBtn : dict.leave.checkBtn}</span>
            </button>
          </div>
        </section>

        {/* Automated Eligibility & Overlap Card */}
        <section className="ui-card rounded-xl p-5 space-y-4 lg:col-span-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-[#0F172A]">
              {dict.leave.evaluationTitle}
            </h2>
            {evaluation && (
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap shrink-0 ${
                  evaluation.verdict === "AUTO_ELIGIBLE"
                    ? "border-emerald-200 bg-[#ECFDF5] text-[#047857]"
                    : evaluation.verdict === "NEEDS_MANAGER_REVIEW"
                      ? "border-amber-200 bg-[#FFFBEB] text-[#B45309]"
                      : "border-rose-200 bg-[#FFF1F2] text-[#BE123C]"
                }`}
              >
                {evaluation.verdict === "AUTO_ELIGIBLE" ? (
                  <CheckCircle2 className="h-3.5 w-3.5" />
                ) : (
                  <AlertTriangle className="h-3.5 w-3.5" />
                )}
                <span>
                  {evaluation.verdict === "AUTO_ELIGIBLE"
                    ? dict.leave.verdictAuto
                    : evaluation.verdict === "NEEDS_MANAGER_REVIEW"
                      ? dict.leave.verdictReview
                      : dict.leave.verdictInsufficient}
                </span>
              </span>
            )}
          </div>

          {checking ? (
            <ActionLoader
              title={dict.feedback.leaveCheckTitle}
              steps={dict.feedback.leaveCheckSteps}
            />
          ) : !evaluation || !parsedInput ? (
            <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50/70 p-6 text-center text-sm text-[#475569]">
              {dict.leave.inputPlaceholder}
            </div>
          ) : (
            <div className="space-y-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                  <p className="text-xs text-[#475569]">{dict.leave.parsedDates}</p>
                  <p className="font-mono-tabular mt-1 text-sm font-semibold text-[#0F172A]">
                    {parsedInput.startDate} .. {parsedInput.endDate}
                  </p>
                  <p className="font-mono-tabular mt-0.5 text-xs text-[#475569]">
                    {evaluation.businessDays} {dict.leave.workingDays}
                  </p>
                </div>

                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                  <p className="text-xs text-[#475569]">{dict.leave.balanceCheck}</p>
                  <p className="font-mono-tabular mt-1 text-sm font-semibold text-[#0F172A]">
                    {evaluation.balanceBefore} {dict.leave.daysAvailable} →{" "}
                    {evaluation.balanceAfter} {dict.leave.daysRemainingAfter}
                  </p>
                  {!evaluation.hasSufficientBalance && (
                    <p className="mt-0.5 text-xs font-medium text-[#BE123C]">
                      {dict.leave.insufficientBalance}
                    </p>
                  )}
                </div>
              </div>

              {!evaluation.hasSufficientBalance && parsedInput && (
                <div className="rounded-lg border border-amber-200 bg-[#FFFBEB] p-3 text-xs text-[#0F172A] space-y-2">
                  <p className="font-medium">
                    {evaluation.balanceBefore > 0
                      ? dict.leave.splitSuggestionPaidAndUnpaid
                          .replace(
                            "{paid}",
                            String(Math.min(evaluation.balanceBefore, evaluation.businessDays))
                          )
                          .replace(
                            "{unpaid}",
                            String(
                              Math.max(
                                0,
                                evaluation.businessDays -
                                  Math.min(evaluation.balanceBefore, evaluation.businessDays)
                              )
                            )
                          )
                      : dict.leave.splitSuggestionZeroPaid}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={handleSwitchToUnpaid}
                      className="rounded-md border border-amber-300 bg-white px-2.5 py-1 text-xs font-semibold text-[#B45309] hover:bg-amber-100/70 whitespace-nowrap shrink-0"
                    >
                      {dict.leave.switchUnpaidBtn}
                    </button>
                    {evaluation.balanceBefore > 0 && (
                      <button
                        type="button"
                        onClick={handleCapToPaidBalance}
                        className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-[#0F172A] hover:bg-slate-100 whitespace-nowrap shrink-0"
                      >
                        {dict.leave.capPaidBtn.replace(
                          "{paid}",
                          String(evaluation.balanceBefore)
                        )}
                      </button>
                    )}
                  </div>
                </div>
              )}

              {evaluation.excludedHolidays.length > 0 && (
                <div className="rounded-lg border border-blue-200 bg-blue-50/60 px-3 py-2 text-xs text-[#0F172A]">
                  <span className="font-semibold">{dict.leave.excludedHolidays}: </span>
                  {evaluation.excludedHolidays
                    .map((h) => `${h.date} (${state.locale === "ro" ? h.nameRo : h.nameEn})`)
                    .join(", ")}
                </div>
              )}

              <div
                className={`rounded-lg border p-3 text-xs ${
                  evaluation.coveragePercent < evaluation.thresholdPercent ||
                  evaluation.overlapCount > 0
                    ? "border-rose-200 bg-[#FFF1F2]/70 text-[#0F172A]"
                    : "border-emerald-200 bg-[#ECFDF5]/70 text-[#0F172A]"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold">{dict.leave.teamOverlap}</span>
                  <span className="font-mono-tabular font-semibold">
                    {dict.leave.coverageLabel}: {evaluation.coveragePercent}% (
                    {dict.leave.thresholdLabel}: {evaluation.thresholdPercent}%)
                  </span>
                </div>
                <p className="mt-1 text-[#475569]">
                  {evaluation.overlapCount > 0
                    ? `${dict.leave.overlapWith}: ${evaluation.overlappingEmployeeNames.join(", ")}`
                    : dict.leave.noOverlap}
                </p>
              </div>

              {evaluation.suggestedDates.length > 0 && (
                <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
                  <p className="text-xs font-semibold text-[#0F172A]">
                    {dict.leave.suggestedWindows}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {evaluation.suggestedDates.map((win) => (
                      <button
                        key={`${win.startDate}-${win.endDate}`}
                        type="button"
                        onClick={() =>
                          handleApplyAlternativeDates(win.startDate, win.endDate)
                        }
                        className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-[#0F172A] hover:bg-blue-50 hover:border-blue-300 whitespace-nowrap shrink-0"
                      >
                        <span className="font-mono-tabular">
                          {win.startDate} .. {win.endDate} ({win.coveragePercent}%)
                        </span>
                        <span className="text-[#2563EB] font-semibold">
                          {dict.leave.applyDates}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {submittedNotice ? (
                <div className="rounded-lg border border-emerald-200 bg-[#ECFDF5] px-3 py-2.5 text-xs font-medium text-[#047857]">
                  {dict.leave.selfServiceFeedback}
                </div>
              ) : (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleSubmitToQueue}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#0F172A] px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60 active:scale-[0.98] whitespace-nowrap shrink-0"
                >
                  {submitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                  <span>
                    {submitting ? dict.feedback.savingLabel : dict.leave.submitRequestBtn}
                  </span>
                </button>
              )}
            </div>
          )}
        </section>
      </div>

      {/* Department Leave Timeline (Dynamic 2-Month Window) */}
      <section id="department-calendar" className="scroll-mt-28 ui-card rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <CalendarIcon className="h-4 w-4 text-[#2563EB]" />
            <h2 className="text-base font-semibold text-[#0F172A]">
              {calendarWindow.firstLabel} · {calendarWindow.secondLabel}
            </h2>
            <div className="inline-flex items-center gap-1 ml-1">
              <button
                type="button"
                onClick={() => setWindowAnchor((prev) => shiftYearMonth(prev, -2))}
                aria-label={dict.leave.calendarPrevBtn}
                title={dict.leave.calendarPrevBtn}
                className="rounded-md border border-slate-200 bg-white p-1 text-[#475569] hover:bg-slate-50 hover:text-[#0F172A]"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setWindowAnchor((prev) => shiftYearMonth(prev, 2))}
                aria-label={dict.leave.calendarNextBtn}
                title={dict.leave.calendarNextBtn}
                className="rounded-md border border-slate-200 bg-white p-1 text-[#475569] hover:bg-slate-50 hover:text-[#0F172A]"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
          <div className="flex items-center gap-3 text-xs text-[#475569]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-[#059669]" />
              <span>{dict.leave.statusApproved}</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-[#D97706]" />
              <span>{dict.leave.statusPending}</span>
            </span>
          </div>
        </div>

        {/* Mobile compact timeline cards */}
        <div className="space-y-3 md:hidden">
          {(["Engineering", "Sales & Growth", "Operations & Finance"] as Department[]).map(
            (dept) => {
              const items = timelineLeavesByDept[dept];
              return (
                <div
                  key={dept}
                  className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 space-y-2"
                >
                  <p className="text-xs font-semibold text-[#0F172A]">{dept}</p>
                  {items.length === 0 ? (
                    <p className="text-xs text-[#475569]">{dict.leave.noOverlap}</p>
                  ) : (
                    <div className="space-y-1.5">
                      {items.map((req) => (
                        <div
                          key={req.id}
                          className="flex items-center justify-between gap-2 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                        >
                          <span className="font-medium text-[#0F172A] truncate">
                            {req.employeeName}
                          </span>
                          <span
                            className={`font-mono-tabular rounded px-1.5 py-0.5 text-[11px] font-medium text-white whitespace-nowrap shrink-0 ${
                              req.status === "approved"
                                ? "bg-[#059669]"
                                : "bg-[#D97706]"
                            }`}
                          >
                            {req.startDate.slice(5)}..{req.endDate.slice(5)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            }
          )}
        </div>

        {/* Desktop 61-day horizontal timeline */}
        <div className="hidden md:block overflow-x-auto">
          <div className="min-w-[720px] space-y-3">
            <div className="grid grid-cols-12 text-xs font-medium text-[#475569] border-b border-slate-200 pb-1.5 gap-3">
              <div className="col-span-2">{dict.onboarding.department}</div>
              <div className="col-span-4">{dict.leave.employeeSelect} · {dict.leave.parsedDates}</div>
              <div className="col-span-6 grid grid-cols-2">
                <span>{calendarWindow.firstLabel}</span>
                <span>{calendarWindow.secondLabel}</span>
              </div>
            </div>

            {(["Engineering", "Sales & Growth", "Operations & Finance"] as Department[]).map(
              (dept) => {
                const items = timelineLeavesByDept[dept];
                const windowStartMs = parseIsoDate(calendarWindow.startIso).getTime();
                return (
                  <div key={dept} className="grid grid-cols-12 items-start gap-3 py-1">
                    <div className="col-span-2 text-xs font-semibold text-[#0F172A] pt-1">
                      {dept}
                    </div>
                    <div className="col-span-10 space-y-1.5">
                      {items.length === 0 ? (
                        <div className="flex h-7 items-center rounded border border-dashed border-slate-200 bg-slate-50/50 px-3 text-xs text-slate-600">
                          {dict.leave.noOverlap}
                        </div>
                      ) : (
                        items.map((req) => {
                          const reqStartOff = Math.round(
                            (parseIsoDate(req.startDate).getTime() - windowStartMs) / 86_400_000
                          );
                          const reqEndOff = Math.round(
                            (parseIsoDate(req.endDate).getTime() - windowStartMs) / 86_400_000
                          );
                          const startOff = Math.max(0, reqStartOff);
                          const endOff = Math.min(calendarWindow.totalDays - 1, reqEndOff);
                          const leftPct = (startOff / calendarWindow.totalDays) * 100;
                          const widthPct = Math.max(
                            4,
                            ((endOff - startOff + 1) / calendarWindow.totalDays) * 100
                          );
                          return (
                            <div
                              key={req.id}
                              className="grid grid-cols-10 items-center gap-3"
                            >
                              <div className="col-span-4 flex items-center justify-between gap-2 rounded border border-slate-200 bg-white px-2.5 py-1 text-xs">
                                <span className="font-medium text-[#0F172A] truncate">
                                  {req.employeeName}
                                </span>
                                <span className="font-mono-tabular text-[11px] font-medium text-[#475569] whitespace-nowrap shrink-0">
                                  {req.startDate.slice(5)} .. {req.endDate.slice(5)} ({req.businessDays}
                                  {state.locale === "ro" ? "z" : "d"})
                                </span>
                              </div>
                              <div className="col-span-6 relative h-7 rounded bg-slate-100 border border-slate-200/80">
                                <div
                                  aria-hidden="true"
                                  style={{ left: `${calendarWindow.dividerPct}%` }}
                                  className="pointer-events-none absolute top-0 bottom-0 w-px bg-slate-300/80"
                                />
                                <div
                                  style={{
                                    left: `${leftPct}%`,
                                    width: `${Math.min(100 - leftPct, widthPct)}%`,
                                  }}
                                  title={`${req.employeeName}: ${req.startDate} .. ${req.endDate}`}
                                  className={`absolute top-1 bottom-1 rounded ${
                                    req.status === "approved"
                                      ? "bg-[#047857]"
                                      : "bg-[#D97706]"
                                  }`}
                                />
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                );
              }
            )}

            {outsideWindowLeaves.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-2.5 text-xs text-[#475569]">
                <span className="font-medium text-[#0F172A]">
                  {dict.leave.calendarOutsideLabel}:
                </span>
                {outsideWindowLeaves.map((req) => (
                  <span
                    key={req.id}
                    className={`font-mono-tabular inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                      req.status === "approved"
                        ? "border-emerald-200 bg-[#ECFDF5] text-[#047857]"
                        : "border-amber-200 bg-[#FFFBEB] text-[#B45309]"
                    }`}
                  >
                    <span>{req.employeeName}:</span>
                    <span>
                      {req.startDate} .. {req.endDate}
                    </span>
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Manager Approval Queue */}
      {mode === "manager" && (
        <section id="approval-queue" className="scroll-mt-28 ui-card rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <h2 className="text-base font-semibold text-[#0F172A]">
                {dict.leave.queueTitle}
              </h2>
              <HitlBadge variant="human_gate" />
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setQueueFilter("all")}
                className={`rounded-lg border px-3 py-1 text-xs font-medium whitespace-nowrap shrink-0 ${
                  queueFilter === "all"
                    ? "border-[#2563EB] bg-blue-50 text-[#2563EB]"
                    : "border-slate-200 bg-white text-[#475569]"
                }`}
              >
                {dict.leave.filterAll}
              </button>
              <button
                type="button"
                onClick={() => setQueueFilter("pending")}
                className={`rounded-lg border px-3 py-1 text-xs font-medium whitespace-nowrap shrink-0 ${
                  queueFilter === "pending"
                    ? "border-[#2563EB] bg-blue-50 text-[#2563EB]"
                    : "border-slate-200 bg-white text-[#475569]"
                }`}
              >
                {dict.leave.filterPending}
              </button>
            </div>
          </div>

          {filteredQueue.length === 0 ? (
            <p className="text-sm text-[#475569]">{dict.leave.noRequests}</p>
          ) : (
            <div className="space-y-3">
              {filteredQueue.map((req) => {
                const managerLabel = resolveDepartmentApprover(
                  state.employees,
                  req.department
                );

                const altSuggestion = req.suggestedDates[0];

                return (
                  <div
                    key={req.id}
                    className="rounded-xl border border-slate-200 bg-white p-4"
                  >
                    <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-semibold text-[#0F172A]">
                            {req.employeeName}
                          </span>
                          <span className="text-xs text-[#475569]">{req.department}</span>
                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap shrink-0 ${
                              req.status === "approved"
                                ? "border-emerald-200 bg-[#ECFDF5] text-[#047857]"
                                : req.status === "rejected"
                                  ? "border-rose-200 bg-[#FFF1F2] text-[#BE123C]"
                                  : "border-amber-200 bg-[#FFFBEB] text-[#B45309]"
                            }`}
                          >
                            {req.status === "approved"
                              ? dict.leave.statusApproved
                              : req.status === "rejected"
                                ? dict.leave.statusRejected
                                : dict.leave.statusPending}
                          </span>
                        </div>

                        <p className="font-mono-tabular text-xs text-[#0F172A]">
                          {req.startDate} .. {req.endDate} · {req.businessDays}{" "}
                          {dict.leave.workingDays} · {dict.leave.coverageLabel}{" "}
                          {req.coveragePercent}%
                        </p>
                        <p className="text-xs text-[#475569]">
                          {formatLeaveReason(req.reason, state.locale)}
                        </p>
                        {req.decisionNote && (
                          <p className="text-xs font-medium text-[#B45309]">
                            {humanizeEnumTokens(req.decisionNote, state.locale)}
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {req.status === "pending" && (
                          <>
                            <button
                              type="button"
                              disabled={decidingId === req.id}
                              onClick={async () => {
                                setDecidingId(req.id);
                                try {
                                  await decideLeave({
                                    requestId: req.id,
                                    decision: "approved",
                                    decidedBy: managerLabel,
                                  });
                                  pushToast({
                                    tone: "success",
                                    title: dict.feedback.leaveApprovedSuccess,
                                    description: `${req.employeeName} · ${req.startDate} .. ${req.endDate}`,
                                  });
                                } finally {
                                  setDecidingId(null);
                                }
                              }}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-[#047857] px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-800 disabled:opacity-60 active:scale-[0.98] whitespace-nowrap shrink-0"
                            >
                              {decidingId === req.id && (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              )}
                              <span>{dict.leave.approveBtn}</span>
                            </button>
                            <button
                              type="button"
                              disabled={decidingId === req.id}
                              onClick={async () => {
                                setDecidingId(req.id);
                                try {
                                  await decideLeave({
                                    requestId: req.id,
                                    decision: "rejected",
                                    decidedBy: managerLabel,
                                    decisionNote:
                                      state.locale === "ro"
                                        ? altSuggestion
                                          ? `Alternativă propusă: ${altSuggestion.startDate} - ${altSuggestion.endDate} (acoperire ${altSuggestion.coveragePercent}%)`
                                          : "Respins din cauza suprapunerii din departament."
                                        : altSuggestion
                                          ? `Suggested alternative: ${altSuggestion.startDate} - ${altSuggestion.endDate} (${altSuggestion.coveragePercent}% coverage)`
                                          : "Declined due to team coverage conflict.",
                                  });
                                  pushToast({
                                    tone: "info",
                                    title: dict.feedback.leaveRejectedSuccess,
                                    description: req.employeeName,
                                  });
                                } finally {
                                  setDecidingId(null);
                                }
                              }}
                              className="rounded-lg border border-rose-200 bg-[#FFF1F2] px-3 py-1.5 text-xs font-medium text-[#BE123C] hover:bg-rose-100 disabled:opacity-60 active:scale-[0.98] whitespace-nowrap shrink-0"
                            >
                              {altSuggestion
                                ? dict.leave.rejectWithSuggestionBtn
                                : dict.leave.rejectBtn}
                            </button>
                          </>
                        )}

                        {req.status === "approved" && (
                          <button
                            type="button"
                            onClick={() => handleDownloadIcs(req)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-[#0F172A] hover:bg-slate-50 whitespace-nowrap shrink-0"
                          >
                            <Download className="h-3.5 w-3.5" />
                            <span>
                              {dict.leave.downloadIcsBtn}
                              <span className="sr-only">
                                {" "}
                                {req.employeeName} {req.startDate}
                              </span>
                            </span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
