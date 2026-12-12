"use client";

import { useMemo, useState } from "react";
import { CheckCircle2, Loader2, ShieldAlert, Sparkles } from "lucide-react";
import { calculateLiquidation } from "@/lib/domain/liquidation";
import {
  buildOffboardingTasks,
  buildTerminationNoticeText,
} from "@/lib/domain/workflows";
import { RateLimitInfo } from "@/lib/ai/rate-limit";
import { useHr } from "@/lib/storage/store";
import { AiNoticeReason, TerminationReason } from "@/lib/storage/types";
import { ActionLoader } from "@/components/shared/ActionLoader";
import { HitlBadge } from "@/components/shared/HitlBadge";
import { PrintableDoc } from "@/components/shared/PrintableDoc";

export default function OffboardingPage() {
  const { state, dict, getAiHeaders, notifyRateLimit, finalizeOffboarding, pushToast } = useHr();

  const eligibleEmployees = useMemo(
    () => state.employees.filter((e) => e.status === "active" || e.status === "onboarding"),
    [state.employees]
  );

  const defaultEmpId =
    eligibleEmployees.find((e) => e.id === "emp-6")?.id ?? eligibleEmployees[0]?.id ?? "";

  const [selectedEmpId, setSelectedEmpId] = useState(defaultEmpId);
  const [reason, setReason] = useState<TerminationReason>("resignation");
  const [lastWorkingDay, setLastWorkingDay] = useState("2026-08-14");
  const [notes, setNotes] = useState("");
  const effectiveNotes =
    notes ||
    (state.locale === "ro"
      ? "Transfer clienți și conturi active către Igor Sava (Head of Sales)."
      : "Active pipeline accounts handed over to Igor Sava (Head of Sales).");
  const [aiDraftNote, setAiDraftNote] = useState<string | null>(null);
  const [drafting, setDrafting] = useState(false);
  const [finalizing, setFinalizing] = useState(false);
  const [humanChecked, setHumanChecked] = useState<Record<string, boolean>>({});
  const [finalizedEmpName, setFinalizedEmpName] = useState<string | null>(null);

  const approverName = useMemo(() => {
    const financeOrLead = state.employees.find(
      (e) =>
        e.status === "active" &&
        e.id !== selectedEmpId &&
        /finance|controller|head|lead/i.test(e.role)
    );
    return financeOrLead
      ? `${financeOrLead.fullName} (${financeOrLead.role})`
      : "Operations Lead";
  }, [state.employees, selectedEmpId]);

  const effectiveEmpId = eligibleEmployees.some((e) => e.id === selectedEmpId)
    ? selectedEmpId
    : (eligibleEmployees[0]?.id ?? "");

  const selectedEmployee = eligibleEmployees.find((e) => e.id === effectiveEmpId);

  const liquidation = useMemo(() => {
    if (!selectedEmployee) return null;
    return calculateLiquidation(selectedEmployee, lastWorkingDay, state.policy);
  }, [selectedEmployee, lastWorkingDay, state.policy]);

  const tasks = useMemo(() => {
    if (!selectedEmployee) return [];
    return buildOffboardingTasks(selectedEmployee);
  }, [selectedEmployee]);

  const humanTasks = useMemo(
    () => tasks.filter((t) => t.phase === "human_verification"),
    [tasks]
  );

  const allHumanTasksConfirmed =
    humanTasks.length > 0 && humanTasks.every((t) => Boolean(humanChecked[t.id]));

  const noticeContent = useMemo(() => {
    if (!selectedEmployee || !liquidation) return "";
    const base = buildTerminationNoticeText({
      employee: selectedEmployee,
      reason,
      liquidation,
      notes: aiDraftNote ? `${effectiveNotes}\n\n${aiDraftNote}` : effectiveNotes,
      policy: state.policy,
      locale: state.locale,
    });
    return base;
  }, [selectedEmployee, liquidation, reason, effectiveNotes, aiDraftNote, state.policy, state.locale]);

  const handleGenerateDraft = async () => {
    if (!selectedEmployee || !liquidation) return;
    setDrafting(true);
    try {
      const res = await fetch("/api/ai/draft-offboarding", {
        method: "POST",
        headers: getAiHeaders(),
        body: JSON.stringify({
          employeeName: selectedEmployee.fullName,
          role: selectedEmployee.role,
          department: selectedEmployee.department,
          reason,
          lastWorkingDay,
          unusedLeaveDays: liquidation.unusedLeaveDays,
          totalSettlementEur: liquidation.totalSettlementEur,
          notes: effectiveNotes,
        }),
      });
      const json = (await res.json()) as {
        handoverChecklistSummaryEn?: string;
        handoverChecklistSummaryRo?: string;
        rateLimited?: boolean;
        rateLimitInfo?: RateLimitInfo;
        noticeReason?: AiNoticeReason;
      };
      notifyRateLimit(json.rateLimited, json.rateLimitInfo, json.noticeReason);
      const summary =
        state.locale === "ro"
          ? json.handoverChecklistSummaryRo
          : json.handoverChecklistSummaryEn;
      if (summary) setAiDraftNote(summary);
      pushToast({
        tone: "success",
        title: dict.feedback.offboardingDraftSuccess,
        description: `${selectedEmployee.fullName} · ${liquidation.totalSettlementEur.toFixed(2)} EUR`,
      });
    } finally {
      setDrafting(false);
    }
  };

  const handleFinalize = async () => {
    if (!selectedEmployee || !liquidation || !allHumanTasksConfirmed) return;
    setFinalizing(true);
    try {
      const finalizedName = selectedEmployee.fullName;
      const totalSettlement = liquidation.totalSettlementEur.toFixed(2);
      await finalizeOffboarding({
        employee: selectedEmployee,
        reason,
        lastWorkingDay,
        liquidation,
        finalizedBy: approverName,
      });
      setFinalizedEmpName(finalizedName);
      setHumanChecked({});
      setAiDraftNote(null);
      pushToast({
        tone: "success",
        title: dict.feedback.offboardingFinalizedSuccess,
        description: `${finalizedName} · ${totalSettlement} EUR`,
      });
    } finally {
      setFinalizing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight text-[#0F172A]">
          {dict.offboarding.title}
        </h1>
        <p className="text-sm text-[#475569] max-w-3xl">{dict.offboarding.subtitle}</p>
      </div>

      {finalizedEmpName && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-[#ECFDF5] px-4 py-3 text-sm font-medium text-[#047857]">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>
            {finalizedEmpName}: {dict.offboarding.finalizedBanner}
          </span>
        </div>
      )}

      {!selectedEmployee || !liquidation ? (
        <div className="ui-card rounded-xl p-6 text-sm text-[#475569]">
          {dict.offboarding.noActiveEmployees}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left: Trigger & Financial Liquidation */}
          <div className="space-y-6 lg:col-span-5 no-print">
            <section className="ui-card rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-semibold text-[#0F172A]">
                  {dict.offboarding.selectEmployee}
                </h2>
                <HitlBadge variant="auto" />
              </div>

              <div className="space-y-3">
                <div className="space-y-1">
                  <label
                    htmlFor="off-employee"
                    className="block text-xs font-medium text-[#0F172A]"
                  >
                    {dict.offboarding.selectEmployee}
                  </label>
                  <select
                    id="off-employee"
                    value={effectiveEmpId}
                    onChange={(e) => {
                      setSelectedEmpId(e.target.value);
                      setHumanChecked({});
                      setFinalizedEmpName(null);
                    }}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#0F172A]"
                  >
                    {eligibleEmployees.map((emp) => (
                      <option key={emp.id} value={emp.id}>
                        {emp.fullName} ({emp.role} · {emp.department})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <label
                      htmlFor="off-reason"
                      className="block text-xs font-medium text-[#0F172A]"
                    >
                      {dict.offboarding.reasonLabel}
                    </label>
                    <select
                      id="off-reason"
                      value={reason}
                      onChange={(e) => setReason(e.target.value as TerminationReason)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#0F172A]"
                    >
                      <option value="resignation">{dict.offboarding.reasonResignation}</option>
                      <option value="mutual_agreement">{dict.offboarding.reasonMutual}</option>
                      <option value="contract_end">{dict.offboarding.reasonContractEnd}</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label
                      htmlFor="off-last-day"
                      className="block text-xs font-medium text-[#0F172A]"
                    >
                      {dict.offboarding.lastDayLabel}
                    </label>
                    <input
                      id="off-last-day"
                      type="date"
                      value={lastWorkingDay}
                      onChange={(e) => setLastWorkingDay(e.target.value)}
                      className="font-mono-tabular w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#0F172A]"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="off-notes"
                    className="block text-xs font-medium text-[#0F172A]"
                  >
                    {dict.offboarding.notesLabel}
                  </label>
                  <textarea
                    id="off-notes"
                    rows={2}
                    value={effectiveNotes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder={dict.offboarding.notesPlaceholder}
                    className="w-full rounded-lg border border-slate-300 bg-white p-2.5 text-sm text-[#0F172A]"
                  />
                </div>

                <button
                  type="button"
                  disabled={drafting}
                  onClick={handleGenerateDraft}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-[#0F172A] hover:bg-slate-50 disabled:opacity-60 whitespace-nowrap shrink-0"
                >
                  {drafting ? (
                    <Loader2 className="h-3.5 w-3.5 text-[#2563EB] animate-spin" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5 text-[#2563EB]" />
                  )}
                  <span>
                    {drafting
                      ? dict.offboarding.generatingBtn
                      : dict.offboarding.generateDraftBtn}
                  </span>
                </button>

                {drafting && (
                  <ActionLoader
                    title={dict.feedback.offboardingDraftTitle}
                    subtitle={selectedEmployee.fullName}
                    steps={dict.feedback.offboardingDraftSteps}
                  />
                )}
              </div>
            </section>

            {/* Financial Liquidation Table */}
            <section className="ui-card rounded-xl p-5 space-y-3">
              <h2 className="text-base font-semibold text-[#0F172A]">
                {dict.offboarding.liquidationTitle}
              </h2>

              <dl className="divide-y divide-slate-200 text-sm">
                <div className="flex justify-between py-2">
                  <dt className="text-[#475569]">{dict.offboarding.monthlySalary}</dt>
                  <dd className="font-mono-tabular font-medium text-[#0F172A]">
                    {liquidation.monthlySalaryEur.toFixed(2)} EUR
                  </dd>
                </div>
                <div className="flex justify-between py-2">
                  <dt className="text-[#475569]">{dict.offboarding.dailyRate}</dt>
                  <dd className="font-mono-tabular font-medium text-[#0F172A]">
                    {liquidation.dailyRateEur.toFixed(2)} EUR
                  </dd>
                </div>
                <div className="flex justify-between gap-4 py-2">
                  <dt className="text-[#475569]">
                    <span>{dict.offboarding.accruedYtd}</span>
                    <span className="block text-[11px] text-[#64748B]">
                      {dict.offboarding.accruedNote
                        .replace("{date}", liquidation.lastWorkingDay)
                        .replace("{total}", String(selectedEmployee.annualLeaveTotal))
                        .replace("{remaining}", String(selectedEmployee.annualLeaveRemaining))}
                    </span>
                  </dt>
                  <dd className="font-mono-tabular font-medium text-[#0F172A] whitespace-nowrap shrink-0">
                    {liquidation.accruedDaysYtd.toFixed(2)} {dict.directory.daysUnit}
                  </dd>
                </div>
                <div className="flex justify-between py-2">
                  <dt className="text-[#475569]">{dict.offboarding.usedYtd}</dt>
                  <dd className="font-mono-tabular font-medium text-[#0F172A]">
                    {liquidation.usedDaysYtd.toFixed(2)} {dict.directory.daysUnit}
                  </dd>
                </div>
                <div className="flex justify-between py-2">
                  <dt className="text-[#475569]">{dict.offboarding.unusedDays}</dt>
                  <dd className="font-mono-tabular font-semibold text-[#2563EB]">
                    {liquidation.unusedLeaveDays.toFixed(2)} {dict.directory.daysUnit}
                  </dd>
                </div>
                <div className="flex justify-between py-2">
                  <dt className="text-[#475569]">{dict.offboarding.unusedLeavePayout}</dt>
                  <dd className="font-mono-tabular font-semibold text-[#0F172A]">
                    {liquidation.unusedLeavePayoutEur.toFixed(2)} EUR
                  </dd>
                </div>
                <div className="flex justify-between py-2">
                  <dt className="text-[#475569]">
                    {dict.offboarding.finalMonthSalary} (
                    {liquidation.workedDaysInFinalMonth}/
                    {liquidation.finalMonthTotalWorkingDays})
                  </dt>
                  <dd className="font-mono-tabular font-semibold text-[#0F172A]">
                    {liquidation.finalMonthSalaryEur.toFixed(2)} EUR
                  </dd>
                </div>
                <div className="flex justify-between pt-3 text-base font-semibold">
                  <dt className="text-[#0F172A]">{dict.offboarding.totalSettlement}</dt>
                  <dd className="font-mono-tabular text-[#047857]">
                    {liquidation.totalSettlementEur.toFixed(2)} EUR
                  </dd>
                </div>
              </dl>
            </section>
          </div>

          {/* Right: Revocation Checklist, Printable Notice & Human Gate */}
          <div className="space-y-6 lg:col-span-7">
            <section className="no-print ui-card rounded-xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-semibold text-[#0F172A]">
                  {dict.offboarding.revocationTitle}
                </h2>
                <HitlBadge variant="human_gate" />
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold text-[#047857]">
                  {dict.offboarding.phaseAuto}
                </p>
                {tasks
                  .filter((t) => t.phase === "auto_scheduled_1800")
                  .map((task) => (
                    <div
                      key={task.id}
                      className="flex flex-wrap items-start justify-between gap-2 rounded-lg border border-emerald-200 bg-[#ECFDF5]/60 px-3 py-2 text-xs text-[#0F172A] sm:flex-nowrap sm:items-center"
                    >
                      <span className="min-w-0 break-words">
                        {state.locale === "ro" ? task.titleRo : task.titleEn}
                      </span>
                      <HitlBadge variant="auto" />
                    </div>
                  ))}
              </div>

              <div className="space-y-2 pt-2">
                <p className="text-xs font-semibold text-[#B45309]">
                  {dict.offboarding.phaseHuman}
                </p>
                {humanTasks.map((task) => {
                  const checked = Boolean(humanChecked[task.id]);
                  return (
                    <label
                      key={task.id}
                      className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-amber-200 bg-[#FFFBEB]/50 px-3 py-2.5 text-sm text-[#0F172A]"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) =>
                          setHumanChecked((prev) => ({
                            ...prev,
                            [task.id]: e.target.checked,
                          }))
                        }
                        className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#2563EB]"
                      />
                      <span>{state.locale === "ro" ? task.titleRo : task.titleEn}</span>
                    </label>
                  );
                })}
              </div>

              <div className="rounded-xl border border-rose-200 bg-[#FFF1F2]/60 p-4 space-y-3">
                <div className="flex items-center gap-2 text-xs font-medium text-[#BE123C]">
                  <ShieldAlert className="h-4 w-4 shrink-0" />
                  <span>{dict.offboarding.humanGateWarning}</span>
                </div>
                <button
                  type="button"
                  disabled={!allHumanTasksConfirmed || finalizing}
                  onClick={handleFinalize}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#E11D48] px-4 py-2.5 text-sm font-medium text-white hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-45 active:scale-[0.98] whitespace-nowrap shrink-0"
                >
                  {finalizing && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>
                    {finalizing ? dict.feedback.savingLabel : dict.offboarding.finalizeBtn}
                  </span>
                </button>
              </div>
            </section>

            <section className="ui-card rounded-xl p-5">
              <PrintableDoc
                title={dict.offboarding.noticeTitle}
                filenameBase={`exit-notice-${selectedEmployee.fullName
                  .toLowerCase()
                  .replace(/\s+/g, "-")}`}
                content={noticeContent}
                kind="notice"
              />
            </section>
          </div>
        </div>
      )}
    </div>
  );
}
