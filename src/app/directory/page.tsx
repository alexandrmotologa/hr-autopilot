"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { useHr } from "@/lib/storage/store";
import { Department } from "@/lib/storage/types";

export default function DirectoryPage() {
  const { state, dict } = useHr();
  const [query, setQuery] = useState("");
  const [deptFilter, setDeptFilter] = useState<"all" | Department>("all");

  const filteredEmployees = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.employees.filter((emp) => {
      if (deptFilter !== "all" && emp.department !== deptFilter) return false;
      if (!q) return true;
      return (
        emp.fullName.toLowerCase().includes(q) ||
        emp.role.toLowerCase().includes(q) ||
        emp.email.toLowerCase().includes(q)
      );
    });
  }, [state.employees, query, deptFilter]);

  const statusBadge = (status: string) => {
    if (status === "active") {
      return (
        <span className="rounded-full border border-emerald-200 bg-[#ECFDF5] px-2.5 py-0.5 text-xs font-medium text-[#047857] whitespace-nowrap shrink-0">
          {dict.directory.statusActive}
        </span>
      );
    }
    if (status === "onboarding") {
      return (
        <span className="rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-[#2563EB] whitespace-nowrap shrink-0">
          {dict.directory.statusOnboarding}
        </span>
      );
    }
    if (status === "on_maternity_leave") {
      return (
        <span className="rounded-full border border-amber-200 bg-[#FFFBEB] px-2.5 py-0.5 text-xs font-medium text-[#B45309] whitespace-nowrap shrink-0">
          {dict.directory.statusMaternity}
        </span>
      );
    }
    return (
      <span className="rounded-full border border-rose-200 bg-[#FFF1F2] px-2.5 py-0.5 text-xs font-medium text-[#BE123C] whitespace-nowrap shrink-0">
        {dict.directory.statusOffboarded}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight text-[#0F172A]">
          {dict.directory.title}
        </h1>
        <p className="text-sm text-[#475569] max-w-3xl">{dict.directory.subtitle}</p>
      </div>

      {/* Policy Rules Summary */}
      <section className="ui-card rounded-xl p-5">
        <h2 className="text-sm font-semibold text-[#0F172A]">
          {dict.directory.policyTitle}
        </h2>
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
            <p className="text-xs text-[#475569]">{dict.directory.policyAnnualLeave}</p>
            <p className="font-mono-tabular mt-1 text-lg font-semibold text-[#0F172A]">
              {state.policy.annualLeaveStandardDays} {dict.directory.daysUnit}
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
            <p className="text-xs text-[#475569]">
              {dict.directory.policyCoverageThreshold}
            </p>
            <p className="font-mono-tabular mt-1 text-lg font-semibold text-[#0F172A]">
              {state.policy.coverageWarningThresholdPercent}%
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
            <p className="text-xs text-[#475569]">{dict.directory.policyDailyDivisor}</p>
            <p className="font-mono-tabular mt-1 text-lg font-semibold text-[#0F172A]">
              {state.policy.dailyDivisor}
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
            <p className="text-xs text-[#475569]">{dict.directory.policyProbation}</p>
            <p className="font-mono-tabular mt-1 text-lg font-semibold text-[#0F172A]">
              {state.policy.probationDays} {dict.directory.daysUnit}
            </p>
          </div>
        </div>
      </section>

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <label htmlFor="directory-search" className="sr-only">
            {dict.directory.searchPlaceholder}
          </label>
          <input
            id="directory-search"
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={dict.directory.searchPlaceholder}
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-blue-600/20"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(["all", "Engineering", "Sales & Growth", "Operations & Finance"] as const).map(
            (dept) => (
              <button
                key={dept}
                type="button"
                onClick={() => setDeptFilter(dept)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 ${
                  deptFilter === dept
                    ? "border-[#2563EB] bg-blue-50 text-[#2563EB]"
                    : "border-slate-200 bg-white text-[#475569] hover:bg-slate-50"
                }`}
              >
                {dept === "all" ? dict.directory.allDepartments : dept}
              </button>
            )
          )}
        </div>
      </div>

      {/* Desktop Table */}
      <section className="hidden md:block ui-card rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-[#475569]">
              <tr>
                <th className="px-4 py-3">{dict.directory.colEmployee}</th>
                <th className="px-4 py-3">{dict.directory.colRoleDept}</th>
                <th className="px-4 py-3">{dict.directory.colStatus}</th>
                <th className="px-4 py-3">{dict.directory.colLeave}</th>
                <th className="px-4 py-3 text-right">{dict.directory.colSalary}</th>
                <th className="px-4 py-3">{dict.directory.colAssets}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {filteredEmployees.map((emp) => (
                <tr key={emp.id} className="hover:bg-slate-50/60">
                  <td className="px-4 py-3.5 align-top">
                    <p className="font-semibold text-[#0F172A]">{emp.fullName}</p>
                    <p className="font-mono-tabular text-xs text-[#475569]">{emp.email}</p>
                  </td>
                  <td className="px-4 py-3.5 align-top">
                    <p className="text-[#0F172A]">{emp.role}</p>
                    <p className="text-xs text-[#475569]">{emp.department}</p>
                  </td>
                  <td className="px-4 py-3.5 align-top">{statusBadge(emp.status)}</td>
                  <td className="font-mono-tabular px-4 py-3.5 align-top text-xs font-medium text-[#0F172A] whitespace-nowrap">
                    {emp.annualLeaveRemaining} / {emp.annualLeaveTotal} {dict.directory.daysUnit}
                  </td>
                  <td className="font-mono-tabular px-4 py-3.5 align-top text-right font-medium text-[#0F172A] whitespace-nowrap">
                    {emp.monthlySalaryEur.toLocaleString("en-US")} EUR
                  </td>
                  <td className="px-4 py-3.5 align-top text-xs text-[#475569]">
                    <p>{emp.hardware.map((h) => h.name).join(", ")}</p>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      {emp.tools.slice(0, 3).join(", ")}
                      {emp.tools.length > 3 ? ` +${emp.tools.length - 3}` : ""}
                    </p>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Mobile Cards */}
      <section className="grid grid-cols-1 gap-3 md:hidden">
        {filteredEmployees.map((emp) => (
          <div key={emp.id} className="ui-card rounded-xl p-4 space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="font-semibold text-[#0F172A] truncate">{emp.fullName}</p>
                <p className="text-xs text-[#475569]">{emp.role}</p>
                <p className="font-mono-tabular text-[11px] text-slate-500 truncate">
                  {emp.email}
                </p>
              </div>
              {statusBadge(emp.status)}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2 text-xs">
              <span className="font-mono-tabular text-[#0F172A]">
                {emp.annualLeaveRemaining}/{emp.annualLeaveTotal} {dict.directory.daysUnit}
              </span>
              <span className="font-mono-tabular font-semibold text-[#0F172A]">
                {emp.monthlySalaryEur.toLocaleString("en-US")} EUR
              </span>
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}
