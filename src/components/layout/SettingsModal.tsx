"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { useHr } from "@/lib/storage/store";
import { AiProviderChoice, Department, DepartmentSalaryBandsSchema } from "@/lib/storage/types";
import { z } from "zod";

type SalaryBands = z.infer<typeof DepartmentSalaryBandsSchema>;

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
}

export function SettingsModal({ open, onClose }: SettingsModalProps) {
  const { dict, settings, state, updateSettings, pushToast } = useHr();

  const [provider, setProvider] = useState<AiProviderChoice>(settings.provider);
  const [apiKey, setApiKey] = useState(settings.apiKey);
  const [model, setModel] = useState(settings.model);
  const [webhookUrl, setWebhookUrl] = useState(settings.webhookUrl);
  const [annualDays, setAnnualDays] = useState(state.policy.annualLeaveStandardDays);
  const [coverageThreshold, setCoverageThreshold] = useState(
    state.policy.coverageWarningThresholdPercent
  );
  const [probationDays, setProbationDays] = useState(state.policy.probationDays);
  const [salaryBands, setSalaryBands] = useState<SalaryBands>(
    () => ({
      Engineering: { ...state.policy.departmentSalaryBands.Engineering },
      "Sales & Growth": { ...state.policy.departmentSalaryBands["Sales & Growth"] },
      "Operations & Finance": { ...state.policy.departmentSalaryBands["Operations & Finance"] },
    })
  );

  if (!open) return null;

  const updateBand = (dept: Department, bound: "min" | "max", value: number) => {
    setSalaryBands((prev) => ({
      ...prev,
      [dept]: {
        ...prev[dept],
        [bound]: Math.max(300, Number(value) || 0),
      },
    }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const normalizedBands: SalaryBands = {
      Engineering: {
        min: salaryBands.Engineering.min,
        max: Math.max(salaryBands.Engineering.min, salaryBands.Engineering.max),
      },
      "Sales & Growth": {
        min: salaryBands["Sales & Growth"].min,
        max: Math.max(salaryBands["Sales & Growth"].min, salaryBands["Sales & Growth"].max),
      },
      "Operations & Finance": {
        min: salaryBands["Operations & Finance"].min,
        max: Math.max(
          salaryBands["Operations & Finance"].min,
          salaryBands["Operations & Finance"].max
        ),
      },
    };
    await updateSettings(
      {
        provider,
        apiKey: apiKey.trim(),
        model: model.trim(),
        webhookUrl: webhookUrl.trim(),
      },
      {
        annualLeaveStandardDays: Math.min(40, Math.max(10, Number(annualDays) || 21)),
        coverageWarningThresholdPercent: Math.min(
          100,
          Math.max(30, Number(coverageThreshold) || 70)
        ),
        probationDays: Math.min(180, Math.max(30, Number(probationDays) || 90)),
        departmentSalaryBands: normalizedBands,
      }
    );
    pushToast({
      tone: "success",
      title: dict.feedback.settingsSaved,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
    >
      <div className="ui-card w-full max-w-lg rounded-xl p-6 max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <h2 id="settings-modal-title" className="text-lg font-semibold text-[#0F172A]">
              {dict.settings.title}
            </h2>
            <p className="mt-1 text-sm text-[#475569]">{dict.settings.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={dict.common.close}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="mt-5 space-y-5">
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-[#0F172A]">
              {dict.settings.aiSectionTitle}
            </h3>

            <div className="space-y-1.5">
              <label
                htmlFor="ai-provider"
                className="block text-xs font-medium text-[#0F172A]"
              >
                {dict.settings.providerLabel}
              </label>
              <select
                id="ai-provider"
                value={provider}
                onChange={(e) => setProvider(e.target.value as AiProviderChoice)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              >
                <option value="auto">{dict.settings.providerAuto}</option>
                <option value="deterministic">{dict.settings.providerDeterministic}</option>
                <option value="openai">{dict.settings.providerOpenAi}</option>
                <option value="anthropic">{dict.settings.providerAnthropic}</option>
                <option value="gemini">{dict.settings.providerGemini}</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="ai-api-key"
                className="block text-xs font-medium text-[#0F172A]"
              >
                {dict.settings.apiKeyLabel}
              </label>
              <input
                id="ai-api-key"
                type="password"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder={dict.settings.apiKeyPlaceholder}
                className="font-mono-tabular w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
              <p className="text-xs text-[#475569]">{dict.settings.apiKeyHint}</p>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="ai-model"
                className="block text-xs font-medium text-[#0F172A]"
              >
                {dict.settings.modelLabel}
              </label>
              <input
                id="ai-model"
                type="text"
                value={model}
                onChange={(e) => setModel(e.target.value)}
                placeholder="gpt-4o-mini / claude-3-5-haiku-latest / gemini-flash-lite-latest"
                className="font-mono-tabular w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
            </div>
          </div>

          <div className="space-y-3 border-t border-slate-200 pt-4">
            <h3 className="text-sm font-semibold text-[#0F172A]">
              {dict.settings.policySectionTitle}
            </h3>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="space-y-1.5">
                <label
                  htmlFor="policy-annual-days"
                  className="block text-xs font-medium text-[#0F172A]"
                >
                  {dict.settings.annualDaysLabel}
                </label>
                <input
                  id="policy-annual-days"
                  type="number"
                  min={10}
                  max={40}
                  value={annualDays}
                  onChange={(e) => setAnnualDays(Number(e.target.value))}
                  className="font-mono-tabular w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#0F172A]"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="policy-coverage-threshold"
                  className="block text-xs font-medium text-[#0F172A]"
                >
                  {dict.settings.coverageThresholdLabel}
                </label>
                <input
                  id="policy-coverage-threshold"
                  type="number"
                  min={30}
                  max={100}
                  value={coverageThreshold}
                  onChange={(e) => setCoverageThreshold(Number(e.target.value))}
                  className="font-mono-tabular w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#0F172A]"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="policy-probation-days"
                  className="block text-xs font-medium text-[#0F172A]"
                >
                  {dict.settings.probationDaysLabel}
                </label>
                <input
                  id="policy-probation-days"
                  type="number"
                  min={30}
                  max={180}
                  value={probationDays}
                  onChange={(e) => setProbationDays(Number(e.target.value))}
                  className="font-mono-tabular w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#0F172A]"
                />
              </div>
            </div>

            <details className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
              <summary className="cursor-pointer text-xs font-semibold text-[#0F172A]">
                {dict.settings.salaryBandsToggle}
              </summary>
              <div className="mt-3 space-y-2.5">
                {(["Engineering", "Sales & Growth", "Operations & Finance"] as Department[]).map(
                  (dept) => (
                    <div
                      key={dept}
                      className="grid grid-cols-1 gap-2 sm:grid-cols-3 sm:items-center"
                    >
                      <span className="text-xs font-medium text-[#475569]">{dept}</span>
                      <input
                        type="number"
                        min={300}
                        aria-label={`${dept} ${dict.settings.minEur}`}
                        value={salaryBands[dept].min}
                        onChange={(e) => updateBand(dept, "min", Number(e.target.value))}
                        className="font-mono-tabular w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-[#0F172A]"
                      />
                      <input
                        type="number"
                        min={300}
                        aria-label={`${dept} ${dict.settings.maxEur}`}
                        value={salaryBands[dept].max}
                        onChange={(e) => updateBand(dept, "max", Number(e.target.value))}
                        className="font-mono-tabular w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-[#0F172A]"
                      />
                    </div>
                  )
                )}
              </div>
            </details>

            <div className="space-y-1.5">
              <label
                htmlFor="outbox-webhook-url"
                className="block text-xs font-medium text-[#0F172A]"
              >
                {dict.settings.webhookLabel}
              </label>
              <input
                id="outbox-webhook-url"
                type="url"
                value={webhookUrl}
                onChange={(e) => setWebhookUrl(e.target.value)}
                placeholder={dict.settings.webhookPlaceholder}
                className="font-mono-tabular w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#0F172A]"
              />
              <p className="text-xs text-[#475569]">{dict.settings.webhookHint}</p>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-[#0F172A] hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              {dict.settings.closeBtn}
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#2563EB] px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 active:scale-[0.98] whitespace-nowrap shrink-0"
            >
              {dict.settings.saveBtn}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
