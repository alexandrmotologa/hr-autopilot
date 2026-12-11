"use client";

import Link from "next/link";
import { ArrowUpRight, CheckCircle2, Clock } from "lucide-react";
import { useHr } from "@/lib/storage/store";
import { computeDepartmentCoverageForWindow } from "@/lib/domain/leave-engine";
import { HitlBadge } from "@/components/shared/HitlBadge";
import { AuditOutboxPanels } from "@/components/shared/AuditOutbox";

export default function CommandCenterPage() {
  const { state, dict, completeMilestone, pushToast } = useHr();

  const activeHeadcount = state.employees.filter(
    (e) => e.status === "active" || e.status === "onboarding"
  ).length;
  const maternityEmployees = state.employees.filter(
    (e) => e.status === "on_maternity_leave"
  );
  const maternityCount = maternityEmployees.length;
  const pendingLeaves = state.leaveRequests.filter((r) => r.status === "pending").length;
  const hoursSaved = (state.metrics.minutesSavedTotal / 60).toFixed(1);

  const engSample = state.employees.find((e) => e.department === "Engineering");
  const augCoverage = engSample
    ? computeDepartmentCoverageForWindow({
        employee: engSample,
        startDate: "2026-08-11",
        endDate: "2026-08-13",
        employees: state.employees,
        leaveRequests: state.leaveRequests,
        ignoreRequestId: "lv-101",
      }).coveragePercent
    : 100;

  const employeesWithProbation = state.employees.filter(
    (e) => e.status !== "offboarded" && e.probationMilestones.length > 0
  );

  const matrixRows = [
    { href: "/onboarding", ...dict.dashboard.matrixRows.onboarding },
    { href: "/leave", ...dict.dashboard.matrixRows.leave },
    { href: "/offboarding", ...dict.dashboard.matrixRows.offboarding },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight text-[#0F172A]">
          {dict.dashboard.title}
        </h1>
        <p className="text-sm text-[#475569] max-w-3xl">{dict.dashboard.subtitle}</p>
      </div>

      {/* Operational KPI strip with primary focus on Pending Approvals */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Link
          href="/leave#approval-queue"
          className="ui-card group block rounded-xl p-4 border-blue-200 bg-blue-50/40 transition hover:border-blue-400 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
        >
          <p className="text-xs font-medium text-[#475569]">
            {dict.dashboard.pendingApprovals}
          </p>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="font-mono-tabular text-3xl font-semibold text-[#0F172A]">
              {pendingLeaves}
            </span>
            <span className="btn-nowrap inline-flex items-center gap-1 text-xs font-medium text-[#2563EB] group-hover:text-blue-700">
              <span>{dict.dashboard.pendingApprovalsAction}</span>
              <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </span>
          </div>
        </Link>

        <Link
          href="/directory"
          className="ui-card group block rounded-xl p-4 transition hover:border-blue-300 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-[#475569]">
              {dict.dashboard.activeEmployees}
            </p>
            <ArrowUpRight className="h-3.5 w-3.5 text-slate-400 transition group-hover:text-[#2563EB] shrink-0" />
          </div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="font-mono-tabular text-3xl font-semibold text-[#0F172A]">
              {activeHeadcount}
            </span>
            <span className="font-mono-tabular text-xs text-[#475569]">
              {maternityCount > 0 ? `+${maternityCount}` : "0"} {dict.dashboard.maternityCountNote}
            </span>
          </div>
          {maternityCount > 0 && (
            <p className="mt-1.5 truncate text-[11px] font-medium text-[#B45309]">
              {maternityEmployees.map((e) => `${e.fullName} (${e.role})`).join(", ")}
            </p>
          )}
        </Link>

        <Link
          href="#audit-outbox"
          className="ui-card group block rounded-xl p-4 transition hover:border-blue-300 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-[#475569]">
              {dict.dashboard.automatedTasks}
            </p>
            <ArrowUpRight className="h-3.5 w-3.5 text-slate-400 transition group-hover:text-[#2563EB] shrink-0" />
          </div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="font-mono-tabular text-3xl font-semibold text-[#0F172A]">
              {state.metrics.automatedTasksCount}
            </span>
            <span className="font-mono-tabular text-xs font-medium text-[#047857]">
              {hoursSaved}h {dict.dashboard.hoursSavedLabel}
            </span>
          </div>
        </Link>

        <Link
          href="/leave#department-calendar"
          className="ui-card group block rounded-xl p-4 transition hover:border-blue-300 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-[#475569]">
              {dict.dashboard.teamCoverageToday}
            </p>
            <ArrowUpRight className="h-3.5 w-3.5 text-slate-400 transition group-hover:text-[#2563EB] shrink-0" />
          </div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="font-mono-tabular text-3xl font-semibold text-[#0F172A]">
              {augCoverage}%
            </span>
            <span
              className={`text-xs text-right ${
                augCoverage >= state.policy.coverageWarningThresholdPercent
                  ? "font-medium text-[#047857]"
                  : "text-[#B45309]"
              }`}
            >
              {augCoverage >= state.policy.coverageWarningThresholdPercent
                ? dict.dashboard.coverageOk
                : dict.dashboard.coverageHealthy}
            </span>
          </div>
        </Link>
      </section>

      {/* Autopilot vs Human Responsibility Matrix */}
      <section className="ui-card rounded-xl overflow-hidden">
        <div className="border-b border-slate-200 px-5 py-4">
          <h2 className="text-base font-semibold text-[#0F172A]">
            {dict.dashboard.matrixTitle}
          </h2>
        </div>

        <div className="hidden md:block overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-[#475569]">
              <tr>
                <th className="px-5 py-3">{dict.dashboard.colProcess}</th>
                <th className="px-5 py-3">{dict.dashboard.colAutomated}</th>
                <th className="px-5 py-3">{dict.dashboard.colHuman}</th>
                <th className="px-5 py-3 text-right">{dict.dashboard.colTimeSaved}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {matrixRows.map((row) => (
                <tr key={row.href} className="hover:bg-slate-50/60">
                  <td className="px-5 py-4 align-top">
                    <Link
                      href={row.href}
                      className="btn-nowrap inline-flex items-center gap-1 font-semibold text-[#2563EB] hover:text-blue-700"
                    >
                      <span>{row.process}</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </Link>
                  </td>
                  <td className="px-5 py-4 align-top text-[#0F172A]">
                    <div className="mb-1.5">
                      <HitlBadge variant="auto" />
                    </div>
                    <p className="text-xs leading-relaxed text-[#475569]">{row.automated}</p>
                  </td>
                  <td className="px-5 py-4 align-top text-[#0F172A]">
                    <div className="mb-1.5">
                      <HitlBadge variant="human_gate" />
                    </div>
                    <p className="text-xs leading-relaxed text-[#475569]">{row.human}</p>
                  </td>
                  <td className="font-mono-tabular px-5 py-4 align-top text-right text-xs font-semibold text-[#047857] whitespace-nowrap">
                    {row.saved}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Mobile stacked cards for Matrix */}
        <div className="divide-y divide-slate-200 md:hidden">
          {matrixRows.map((row) => (
            <div key={row.href} className="p-4 space-y-3 bg-white">
              <div className="flex items-center justify-between gap-2">
                <Link
                  href={row.href}
                  className="btn-nowrap inline-flex items-center gap-1 text-sm font-semibold text-[#2563EB]"
                >
                  <span>{row.process}</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
                <span className="font-mono-tabular text-xs font-semibold text-[#047857] whitespace-nowrap shrink-0">
                  {row.saved}
                </span>
              </div>
              <div className="space-y-1">
                <HitlBadge variant="auto" />
                <p className="text-xs leading-relaxed text-[#475569]">{row.automated}</p>
              </div>
              <div className="space-y-1">
                <HitlBadge variant="human_gate" />
                <p className="text-xs leading-relaxed text-[#475569]">{row.human}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Probation Milestones */}
      <section className="ui-card rounded-xl p-5">
        <div className="mb-4 flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-[#0F172A]">
            {dict.dashboard.probationTitle} ({state.policy.probationDays} {dict.directory.daysUnit})
          </h2>
          <span className="font-mono-tabular rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs text-[#475569]">
            {employeesWithProbation.length}
          </span>
        </div>

        {employeesWithProbation.length === 0 ? (
          <p className="text-sm text-[#475569]">{dict.dashboard.probationEmpty}</p>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {employeesWithProbation.map((emp) => (
              <div
                key={emp.id}
                className="rounded-lg border border-slate-200 bg-slate-50/60 p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-[#0F172A]">{emp.fullName}</p>
                    <p className="text-xs text-[#475569]">
                      {emp.role} · {emp.department}
                    </p>
                  </div>
                  {emp.probationEndDate && (
                    <span className="font-mono-tabular rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-[11px] text-[#475569] whitespace-nowrap shrink-0">
                      {dict.dashboard.endsLabel} {emp.probationEndDate}
                    </span>
                  )}
                </div>

                <div className="mt-3 space-y-2">
                  {emp.probationMilestones.map((ms) => (
                    <div
                      key={ms.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-slate-200 bg-white px-3 py-2"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-medium text-[#0F172A]">
                          {state.locale === "ro" ? ms.titleRo : ms.titleEn}
                        </p>
                        <p className="font-mono-tabular text-[11px] text-[#475569]">
                          {dict.dashboard.dueLabel}: {ms.dueDate}
                        </p>
                      </div>
                      {ms.completed ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-[#ECFDF5] px-2.5 py-0.5 text-[11px] font-medium text-[#047857] whitespace-nowrap shrink-0">
                          <CheckCircle2 className="h-3 w-3" />
                          <span>{dict.dashboard.completedLabel}</span>
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            completeMilestone(emp.id, ms.id);
                            pushToast({
                              tone: "success",
                              title: dict.feedback.milestoneCompleted,
                              description: `${emp.fullName} · ${
                                state.locale === "ro" ? ms.titleRo : ms.titleEn
                              }`,
                            });
                          }}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-[#0F172A] hover:bg-slate-50 active:scale-[0.98] whitespace-nowrap shrink-0"
                        >
                          <Clock className="h-3 w-3 text-[#2563EB]" />
                          <span>
                            {dict.dashboard.markComplete}
                            <span className="sr-only">
                              {" "}
                              {emp.fullName} {state.locale === "ro" ? ms.titleRo : ms.titleEn}
                            </span>
                          </span>
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Outbox & Audit Trail */}
      <AuditOutboxPanels />
    </div>
  );
}
