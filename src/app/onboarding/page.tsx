"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { CheckCircle2, FileText, ListChecks, Loader2, Sparkles, Upload } from "lucide-react";
import { RateLimitInfo } from "@/lib/ai/rate-limit";
import { CANDIDATE_PRESETS } from "@/lib/data/seed";
import { formatContractTypeLabel, formatEngineLabel } from "@/lib/i18n/labels";
import {
  buildOfferLetterText,
  buildOnboardingHardware,
  buildOnboardingTasks,
  buildProbationMilestones,
  checkSalaryBudgetBand,
  WorkstationKit,
} from "@/lib/domain/workflows";
import { useHr } from "@/lib/storage/store";
import {
  AiNoticeReason,
  ContractType,
  Department,
  Employee,
  ParsedCandidate,
} from "@/lib/storage/types";
import { ActionLoader } from "@/components/shared/ActionLoader";
import { HitlBadge } from "@/components/shared/HitlBadge";
import { PrintableDoc } from "@/components/shared/PrintableDoc";

export default function OnboardingPage() {
  const { state, dict, getAiHeaders, notifyRateLimit, approveOnboarding, pushToast } = useHr();

  const [rawTextOverride, setRawTextOverride] = useState<string | null>(null);
  const [activePresetId, setActivePresetId] = useState<string | null>(null);
  const activePreset = activePresetId
    ? CANDIDATE_PRESETS.find((p) => p.id === activePresetId) ?? null
    : null;
  const rawText =
    rawTextOverride !== null
      ? rawTextOverride
      : activePreset
        ? state.locale === "ro"
          ? (activePreset.rawTextRo ?? activePreset.rawText)
          : activePreset.rawText
        : "";
  const [parsing, setParsing] = useState(false);
  const [approving, setApproving] = useState(false);
  const [uploadingFileName, setUploadingFileName] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [engineUsed, setEngineUsed] = useState<string>("deterministic-fallback");
  const [candidate, setCandidate] = useState<ParsedCandidate | null>(null);
  const [kitOverride, setKitOverride] = useState<WorkstationKit | null>(null);
  const workstationKit: WorkstationKit =
    kitOverride ?? (candidate?.contractType === "B2B Contractor" ? "byod" : "macbook");
  const [activeTab, setActiveTab] = useState<"offer" | "tasks">("offer");
  const [taskChecked, setTaskChecked] = useState<Record<string, boolean>>({});

  const approverOptions = useMemo(() => {
    const leads = state.employees.filter(
      (e) =>
        e.status === "active" &&
        /lead|head|controller|manager/i.test(e.role)
    );
    const pool = leads.length > 0 ? leads : state.employees.filter((e) => e.status === "active");
    return pool.map((e) => `${e.fullName} (${e.role})`);
  }, [state.employees]);

  const [selectedApprover, setSelectedApprover] = useState("");
  const approverName =
    selectedApprover && approverOptions.includes(selectedApprover)
      ? selectedApprover
      : (approverOptions[0] ?? "Operations Lead");

  const [approvedEmployeeId, setApprovedEmployeeId] = useState<string | null>(null);

  const handleAnalyze = async () => {
    if (rawText.trim().length < 5) return;
    setParsing(true);
    setUploadingFileName(null);
    setErrorMsg(null);
    setApprovedEmployeeId(null);

    try {
      const res = await fetch("/api/ai/parse-candidate", {
        method: "POST",
        headers: getAiHeaders(),
        body: JSON.stringify({ rawText }),
      });
      const json = (await res.json()) as {
        data?: ParsedCandidate;
        engine?: string;
        rateLimited?: boolean;
        rateLimitInfo?: RateLimitInfo;
        noticeReason?: AiNoticeReason;
        error?: string;
      };
      notifyRateLimit(json.rateLimited, json.rateLimitInfo, json.noticeReason);
      if (!res.ok || !json.data) {
        const msg = json.error ?? "Failed to analyze candidate.";
        setErrorMsg(msg);
        pushToast({ tone: "error", title: msg });
        return;
      }
      setCandidate(json.data);
      const nextEngine = json.engine ?? "deterministic-fallback";
      setEngineUsed(nextEngine);

      const tasks = buildOnboardingTasks(json.data);
      const initialChecks: Record<string, boolean> = {};
      for (const t of tasks) {
        initialChecks[t.id] = t.completed;
      }
      setTaskChecked(initialChecks);
      pushToast({
        tone: "success",
        title: dict.feedback.cvAnalyzedSuccess,
        description: `${json.data.fullName} · ${json.data.role}`,
      });
    } catch {
      const msg = "Network error while analyzing candidate.";
      setErrorMsg(msg);
      pushToast({ tone: "error", title: msg });
    } finally {
      setParsing(false);
    }
  };

  const handleCvFileUpload = async (file: File | null | undefined) => {
    if (!file) return;
    setParsing(true);
    setUploadingFileName(file.name);
    setActivePresetId(null);
    setRawTextOverride("");
    setCandidate(null);
    setErrorMsg(null);
    setApprovedEmployeeId(null);

    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/ai/parse-candidate-file", {
        method: "POST",
        headers: getAiHeaders(false),
        body: formData,
      });
      const json = (await res.json()) as {
        extractedText?: string;
        data?: ParsedCandidate;
        engine?: string;
        rateLimited?: boolean;
        rateLimitInfo?: RateLimitInfo;
        noticeReason?: AiNoticeReason;
        error?: string;
      };
      notifyRateLimit(json.rateLimited, json.rateLimitInfo, json.noticeReason);
      if (json.extractedText) {
        setRawTextOverride(json.extractedText);
      }
      if (!res.ok || !json.data) {
        const msg = json.error ?? "Failed to parse uploaded CV file.";
        setErrorMsg(msg);
        pushToast({ tone: "error", title: msg });
        return;
      }
      setCandidate(json.data);
      setEngineUsed(json.engine ?? "deterministic-fallback");

      const tasks = buildOnboardingTasks(json.data);
      const initialChecks: Record<string, boolean> = {};
      for (const t of tasks) {
        initialChecks[t.id] = t.completed;
      }
      setTaskChecked(initialChecks);
      pushToast({
        tone: "success",
        title: dict.feedback.cvUploadedSuccess,
        description: `${file.name} · ${json.data.fullName}`,
      });
    } catch {
      const msg = "Network error while uploading CV file.";
      setErrorMsg(msg);
      pushToast({ tone: "error", title: msg });
    } finally {
      setParsing(false);
    }
  };

  const budgetCheck = useMemo(() => {
    if (!candidate) return null;
    return checkSalaryBudgetBand(
      candidate.department,
      candidate.monthlySalaryEur,
      state.policy
    );
  }, [candidate, state.policy]);

  const tasks = useMemo(() => {
    if (!candidate) return [];
    return buildOnboardingTasks(candidate, workstationKit);
  }, [candidate, workstationKit]);

  const offerText = useMemo(() => {
    if (!candidate) return "";
    return buildOfferLetterText(candidate, state.policy, state.locale);
  }, [candidate, state.policy, state.locale]);

  const handleApprove = async () => {
    if (!candidate) return;
    const empId = `emp-${Date.now().toString(36)}`;
    const probation = buildProbationMilestones(
      candidate.startDate,
      empId,
      state.policy.probationDays
    );

    const tools =
      candidate.department === "Engineering"
        ? ["Google Workspace", "Slack", "GitHub Org", "Jira", "AWS Staging"]
        : candidate.department === "Sales & Growth"
          ? ["Google Workspace", "Slack", "HubSpot CRM", "Google Analytics"]
          : ["Google Workspace", "Slack", "1C ERP", "Notion"];

    const newEmployee: Employee = {
      id: empId,
      fullName: candidate.fullName,
      email: candidate.email,
      role: candidate.role,
      department: candidate.department,
      monthlySalaryEur: candidate.monthlySalaryEur,
      startDate: candidate.startDate,
      status: "onboarding",
      contractType: candidate.contractType,
      annualLeaveTotal: state.policy.annualLeaveStandardDays,
      annualLeaveRemaining: state.policy.annualLeaveStandardDays,
      annualLeaveUsedYtd: 0,
      managerName: approverName.split(" (")[0],
      tools,
      hardware: buildOnboardingHardware(empId, workstationKit),
      skills: candidate.skills,
      probationEndDate: probation.probationEndDate,
      probationMilestones: probation.milestones,
    };

    setApproving(true);
    try {
      await approveOnboarding({
        employee: newEmployee,
        approvedBy: approverName,
        aiEngine: engineUsed,
      });
      setApprovedEmployeeId(empId);
      pushToast({
        tone: "success",
        title: dict.feedback.offerApprovedSuccess,
        description: `${candidate.fullName} · ${candidate.department}`,
      });
    } finally {
      setApproving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight text-[#0F172A]">
          {dict.onboarding.title}
        </h1>
        <p className="text-sm text-[#475569] max-w-3xl">{dict.onboarding.subtitle}</p>
      </div>

      {/* Step 1: Candidate Intake */}
      <section className="no-print ui-card rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-[#0F172A]">
            {dict.onboarding.stepIntakeTitle}
          </h2>
          <HitlBadge variant="auto" />
        </div>

        <div className="space-y-2">
          <p className="text-xs font-medium text-[#475569]">
            {dict.onboarding.presetsLabel}
          </p>
          <div className="flex flex-wrap gap-2">
            {CANDIDATE_PRESETS.map((preset) => {
              const isActive = activePresetId === preset.id && rawTextOverride === null;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    const label = state.locale === "ro" ? preset.labelRo : preset.labelEn;
                    setUploadingFileName(null);
                    setActivePresetId(preset.id);
                    setRawTextOverride(null);
                    setErrorMsg(null);
                    setApprovedEmployeeId(null);
                    pushToast({
                      tone: "info",
                      title: dict.feedback.presetLoaded,
                      description: label,
                    });
                  }}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                    isActive
                      ? "border-[#2563EB] bg-blue-50 text-[#2563EB]"
                      : "border-slate-200 bg-slate-50 text-[#0F172A] hover:bg-slate-100"
                  }`}
                >
                  {state.locale === "ro" ? preset.labelRo : preset.labelEn}
                </button>
              );
            })}
          </div>
        </div>

        <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-3.5">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#0F172A]">
                {dict.onboarding.uploadLabel}
              </p>
              <p className="text-xs text-[#475569]">{dict.onboarding.uploadHint}</p>
              {uploadingFileName && (
                <p className="font-mono-tabular mt-1 text-[11px] text-[#2563EB] truncate">
                  {uploadingFileName}
                </p>
              )}
            </div>
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-[#0F172A] hover:bg-slate-50 whitespace-nowrap shrink-0">
              <Upload className="h-3.5 w-3.5 text-[#2563EB]" />
              <span>
                {parsing && uploadingFileName
                  ? dict.onboarding.uploadingBtn
                  : dict.onboarding.uploadLabel}
              </span>
              <input
                type="file"
                accept=".pdf,.docx,.txt,.md,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
                className="sr-only"
                disabled={parsing}
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  void handleCvFileUpload(f);
                  e.target.value = "";
                }}
              />
            </label>
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="candidate-raw-text"
              className="block text-xs font-medium text-[#0F172A]"
            >
              {dict.onboarding.rawLabel}
            </label>
            {rawText.trim().length === 0 && !parsing ? (
              <span className="rounded-full border border-amber-200 bg-[#FFFBEB] px-2.5 py-0.5 text-[11px] font-medium text-[#B45309] whitespace-nowrap shrink-0">
                {dict.onboarding.emptyInputBadge}
              </span>
            ) : (
              !parsing && (
                <button
                  type="button"
                  onClick={() => {
                    setActivePresetId(null);
                    setRawTextOverride(null);
                    setUploadingFileName(null);
                    setCandidate(null);
                    setErrorMsg(null);
                    setApprovedEmployeeId(null);
                  }}
                  className="text-xs font-medium text-[#475569] hover:text-[#0F172A] underline underline-offset-2 whitespace-nowrap shrink-0"
                >
                  {dict.onboarding.clearInputBtn}
                </button>
              )
            )}
          </div>
          <textarea
            id="candidate-raw-text"
            rows={6}
            maxLength={20000}
            disabled={parsing}
            value={parsing && uploadingFileName ? "" : rawText}
            onChange={(e) => {
              setActivePresetId(null);
              setRawTextOverride(e.target.value);
            }}
            placeholder={
              parsing && uploadingFileName
                ? `${dict.onboarding.uploadingBtn} (${uploadingFileName})`
                : dict.onboarding.rawPlaceholder
            }
            className={`font-mono-tabular w-full rounded-lg border p-3 text-xs leading-relaxed text-[#0F172A] disabled:bg-slate-50 disabled:text-slate-400 focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-blue-600/20 ${
              rawText.trim().length === 0 && !parsing
                ? "border-dashed border-slate-300 bg-slate-50/50"
                : "border-slate-300 bg-white"
            }`}
          />
          <div className="flex justify-end text-[11px] font-mono-tabular text-[#64748B]">
            {rawText.length} / 20000
          </div>
        </div>

        {errorMsg && (
          <p className="rounded-lg border border-rose-200 bg-[#FFF1F2] px-3 py-2 text-xs text-[#BE123C]">
            {errorMsg}
          </p>
        )}

        <div className="flex justify-end">
          <button
            type="button"
            disabled={parsing || rawText.trim().length < 5}
            onClick={handleAnalyze}
            className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50 active:scale-[0.98] whitespace-nowrap shrink-0"
          >
            {parsing ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            <span>
              {parsing ? dict.onboarding.analyzingBtn : dict.onboarding.analyzeBtn}
            </span>
          </button>
        </div>

        {parsing && (
          <ActionLoader
            title={
              uploadingFileName
                ? dict.feedback.cvUploadTitle
                : dict.feedback.cvTextTitle
            }
            subtitle={uploadingFileName ?? undefined}
            steps={
              uploadingFileName
                ? dict.feedback.cvUploadSteps
                : dict.feedback.cvTextSteps
            }
          />
        )}
      </section>

      {/* Empty state notice when no candidate has been parsed yet */}
      {!candidate && !parsing && (
        <section className="no-print rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-6 text-center">
          <FileText className="mx-auto mb-2 h-6 w-6 text-slate-400" strokeWidth={1.75} />
          <h2 className="text-sm font-semibold text-[#0F172A]">
            {rawText.trim().length === 0
              ? dict.onboarding.emptyStateTitle
              : dict.onboarding.readyToAnalyzeTitle}
          </h2>
          <p className="mx-auto mt-1 max-w-xl text-xs leading-relaxed text-[#475569]">
            {rawText.trim().length === 0
              ? dict.onboarding.emptyStateDesc
              : dict.onboarding.readyToAnalyzeDesc}
          </p>
        </section>
      )}

      {/* Step 2 & 3: Review, Offer Letter, IT Tasks & Human Gate */}
      {candidate && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Editable Candidate Profile */}
          <section className="no-print ui-card rounded-xl p-5 space-y-4 lg:col-span-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-[#0F172A]">
                {dict.onboarding.stepReviewTitle}
              </h2>
              <span className="font-mono-tabular rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] text-[#475569] whitespace-nowrap shrink-0">
                {dict.onboarding.engineTag}: {formatEngineLabel(engineUsed, state.locale)}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1 sm:col-span-2">
                <label htmlFor="cand-name" className="block text-xs font-medium text-[#0F172A]">
                  {dict.onboarding.fullName}
                </label>
                <input
                  id="cand-name"
                  type="text"
                  value={candidate.fullName}
                  onChange={(e) =>
                    setCandidate({ ...candidate, fullName: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-[#0F172A]"
                />
              </div>

              <div className="space-y-1 sm:col-span-2">
                <label htmlFor="cand-email" className="block text-xs font-medium text-[#0F172A]">
                  {dict.onboarding.email}
                </label>
                <input
                  id="cand-email"
                  type="email"
                  value={candidate.email}
                  onChange={(e) => setCandidate({ ...candidate, email: e.target.value })}
                  className="font-mono-tabular w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-[#0F172A]"
                />
              </div>

              <div className="space-y-1 sm:col-span-2">
                <label htmlFor="cand-role" className="block text-xs font-medium text-[#0F172A]">
                  {dict.onboarding.role}
                </label>
                <input
                  id="cand-role"
                  type="text"
                  value={candidate.role}
                  onChange={(e) => setCandidate({ ...candidate, role: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-[#0F172A]"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="cand-dept" className="block text-xs font-medium text-[#0F172A]">
                  {dict.onboarding.department}
                </label>
                <select
                  id="cand-dept"
                  value={candidate.department}
                  onChange={(e) =>
                    setCandidate({
                      ...candidate,
                      department: e.target.value as Department,
                    })
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-[#0F172A]"
                >
                  <option value="Engineering">Engineering</option>
                  <option value="Sales & Growth">Sales & Growth</option>
                  <option value="Operations & Finance">Operations & Finance</option>
                </select>
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="cand-contract"
                  className="block text-xs font-medium text-[#0F172A]"
                >
                  {dict.onboarding.contractType}
                </label>
                <select
                  id="cand-contract"
                  value={candidate.contractType}
                  onChange={(e) =>
                    setCandidate({
                      ...candidate,
                      contractType: e.target.value as ContractType,
                    })
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-[#0F172A]"
                >
                  <option value="Full-Time CIM">
                    {formatContractTypeLabel("Full-Time CIM", state.locale)}
                  </option>
                  <option value="B2B Contractor">
                    {formatContractTypeLabel("B2B Contractor", state.locale)}
                  </option>
                </select>
              </div>

              <div className="space-y-1">
                <label htmlFor="cand-salary" className="block text-xs font-medium text-[#0F172A]">
                  {dict.onboarding.salaryEur}
                </label>
                <input
                  id="cand-salary"
                  type="number"
                  min={500}
                  value={candidate.monthlySalaryEur}
                  onChange={(e) =>
                    setCandidate({
                      ...candidate,
                      monthlySalaryEur: Number(e.target.value) || 0,
                    })
                  }
                  className="font-mono-tabular w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-[#0F172A]"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="cand-start" className="block text-xs font-medium text-[#0F172A]">
                  {dict.onboarding.startDate}
                </label>
                <input
                  id="cand-start"
                  type="date"
                  value={candidate.startDate}
                  onChange={(e) =>
                    setCandidate({ ...candidate, startDate: e.target.value })
                  }
                  className="font-mono-tabular w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-[#0F172A]"
                />
              </div>

              <div className="space-y-1 sm:col-span-2">
                <label htmlFor="cand-kit" className="block text-xs font-medium text-[#0F172A]">
                  {dict.onboarding.equipmentKitLabel}
                </label>
                <select
                  id="cand-kit"
                  value={workstationKit}
                  onChange={(e) => setKitOverride(e.target.value as WorkstationKit)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-[#0F172A]"
                >
                  <option value="macbook">{dict.onboarding.kitMac}</option>
                  <option value="thinkpad">{dict.onboarding.kitThinkpad}</option>
                  <option value="byod">{dict.onboarding.kitByod}</option>
                </select>
              </div>
            </div>

            {budgetCheck && (
              <div
                className={`rounded-lg border px-3 py-2 text-xs ${
                  budgetCheck.withinBand
                    ? "border-emerald-200 bg-[#ECFDF5] text-[#047857]"
                    : "border-amber-200 bg-[#FFFBEB] text-[#B45309]"
                }`}
              >
                <span className="font-medium">
                  {budgetCheck.status === "within_band"
                    ? dict.onboarding.budgetWithin
                    : budgetCheck.status === "above_band"
                      ? dict.onboarding.budgetAbove
                      : dict.onboarding.budgetBelow}
                </span>{" "}
                <span className="font-mono-tabular">
                  ({budgetCheck.minEur} - {budgetCheck.maxEur} EUR)
                </span>
              </div>
            )}

            <div>
              <p className="text-xs font-medium text-[#475569]">{dict.onboarding.skills}</p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {candidate.skills.map((skill) => (
                  <span
                    key={skill}
                    className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs text-[#0F172A]"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div>

            {/* Human Gate */}
            <div className="rounded-xl border border-amber-200 bg-[#FFFBEB]/60 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-[#0F172A]">
                  {dict.onboarding.humanGateTitle}
                </h3>
                <HitlBadge variant="human_gate" />
              </div>
              <p className="text-xs leading-relaxed text-[#475569]">
                {dict.onboarding.humanGateDesc}
              </p>

              <div className="space-y-1">
                <label htmlFor="approver-select" className="sr-only">
                  Approver
                </label>
                <select
                  id="approver-select"
                  value={approverName}
                  onChange={(e) => setSelectedApprover(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-[#0F172A]"
                >
                  {approverOptions.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              {approvedEmployeeId ? (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-[#ECFDF5] px-3 py-2.5 text-xs text-[#047857]">
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span>{dict.onboarding.approvedBanner}</span>
                  </span>
                  <Link
                    href="/directory"
                    className="btn-nowrap font-semibold underline hover:text-emerald-900"
                  >
                    {dict.onboarding.viewInDirectory}
                  </Link>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={approving}
                  onClick={handleApprove}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60 active:scale-[0.98] whitespace-nowrap shrink-0"
                >
                  {approving && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>
                    {approving ? dict.feedback.savingLabel : dict.onboarding.approveBtn}
                  </span>
                </button>
              )}
            </div>
          </section>

          {/* Generated Artifacts Tabs (Offer Letter & Provisioning Tasks) */}
          <section className="ui-card rounded-xl p-5 space-y-4 lg:col-span-7">
            <div className="no-print flex flex-wrap gap-2 border-b border-slate-200 pb-3">
              <button
                type="button"
                onClick={() => setActiveTab("offer")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 ${
                  activeTab === "offer"
                    ? "bg-blue-50 text-[#2563EB]"
                    : "text-[#475569] hover:bg-slate-100"
                }`}
              >
                <FileText className="h-3.5 w-3.5" />
                <span>{dict.onboarding.tabOffer}</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("tasks")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 ${
                  activeTab === "tasks"
                    ? "bg-blue-50 text-[#2563EB]"
                    : "text-[#475569] hover:bg-slate-100"
                }`}
              >
                <ListChecks className="h-3.5 w-3.5" />
                <span>{dict.onboarding.tabTasks}</span>
              </button>
            </div>

            {activeTab === "offer" ? (
              <PrintableDoc
                title={dict.onboarding.tabOffer}
                filenameBase={`offer-${candidate.fullName.toLowerCase().replace(/\s+/g, "-")}`}
                content={offerText}
                kind="offer"
              />
            ) : (
              <div className="space-y-2.5">
                {tasks.map((task) => {
                  const checked = Boolean(taskChecked[task.id]);
                  return (
                    <label
                      key={task.id}
                      className="flex cursor-pointer items-start justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50/60 p-3 hover:bg-slate-50"
                    >
                      <div className="flex items-start gap-2.5 min-w-0">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) =>
                            setTaskChecked((prev) => ({
                              ...prev,
                              [task.id]: e.target.checked,
                            }))
                          }
                          className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#2563EB]"
                        />
                        <span
                          className={`text-sm ${
                            checked ? "text-[#0F172A]" : "text-[#475569]"
                          }`}
                        >
                          {state.locale === "ro" ? task.titleRo : task.titleEn}
                        </span>
                      </div>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap shrink-0 ${
                          task.automated
                            ? "border-emerald-200 bg-[#ECFDF5] text-[#047857]"
                            : "border-amber-200 bg-[#FFFBEB] text-[#B45309]"
                        }`}
                      >
                        {task.automated
                          ? dict.onboarding.taskOwnerAuto
                          : dict.onboarding.taskOwnerHuman}
                      </span>
                    </label>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
