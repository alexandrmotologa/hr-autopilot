"use client";

import { useCallback, useMemo, useState } from "react";
import { CheckCircle2, Download, Loader2, Pencil, Plus, Search, UserPlus, X } from "lucide-react";
import { buildProbationMilestones, resolveDepartmentApprover } from "@/lib/domain/workflows";
import { useEscapeClose } from "@/lib/hooks/useEscapeClose";
import { downloadTextFile } from "@/lib/utils/download";
import { useHr } from "@/lib/storage/store";
import { Department, Employee, EmployeeStatus, HardwareAsset } from "@/lib/storage/types";

function escapeCsvCell(value: string | number): string {
  const str = String(value ?? "");
  const neutralized = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${neutralized.replace(/"/g, '""')}"`;
}

export default function DirectoryPage() {
  const { state, dict, addEmployee, updateEmployee, pushToast } = useHr();
  const [query, setQuery] = useState("");
  const [deptFilter, setDeptFilter] = useState<"all" | Department>("all");
  const [editing, setEditing] = useState<Employee | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [newHardwareName, setNewHardwareName] = useState("");
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const closeModal = useCallback(() => {
    setEditing(null);
    setIsAdding(false);
  }, []);

  useEscapeClose(Boolean(editing), closeModal);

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

  const openEditor = (emp: Employee) => {
    setIsAdding(false);
    setEditing({
      ...emp,
      hardware: emp.hardware.map((h) => ({ ...h })),
      tools: [...emp.tools],
      skills: [...emp.skills],
      probationMilestones: emp.probationMilestones.map((m) => ({ ...m })),
    });
    setNewHardwareName("");
  };

  const openCreator = () => {
    const id = `emp-${Date.now().toString(36)}`;
    const today = new Date().toISOString().slice(0, 10);
    setIsAdding(true);
    setEditing({
      id,
      fullName: "",
      email: "",
      role: "",
      department: "Engineering",
      monthlySalaryEur: 2200,
      startDate: today,
      status: "active",
      contractType: "Full-Time CIM",
      annualLeaveTotal: state.policy.annualLeaveStandardDays,
      annualLeaveRemaining: state.policy.annualLeaveStandardDays,
      annualLeaveUsedYtd: 0,
      managerName: resolveDepartmentApprover(state.employees, "Engineering"),
      tools: ["Google Workspace", "Slack"],
      hardware: [],
      skills: [],
      probationMilestones: [],
    });
    setNewHardwareName("");
  };

  const handleSaveEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || saving) return;
    setSaving(true);
    try {
      const updatedName = editing.fullName.trim();
      if (isAdding) {
        const probation = buildProbationMilestones(
          editing.startDate,
          editing.id,
          state.policy.probationDays
        );
        const createdEmp: Employee = {
          ...editing,
          fullName: updatedName,
          email:
            editing.email.trim() ||
            `${updatedName.toLowerCase().replace(/[^a-z0-9]+/g, ".")}@nordicsoft.md`,
          probationEndDate: probation.probationEndDate,
          probationMilestones: probation.milestones,
        };
        await addEmployee(createdEmp, resolveDepartmentApprover(state.employees, createdEmp.department));
        pushToast({
          tone: "success",
          title: dict.feedback.directoryUpdatedSuccess,
          description: `${dict.directory.employeeAddedSuccess}: ${updatedName}`,
        });
      } else {
        await updateEmployee({
          employee: editing,
          updatedBy: "Operations Manager",
        });
        pushToast({
          tone: "success",
          title: dict.feedback.directoryUpdatedSuccess,
          description: updatedName,
        });
      }
      setEditing(null);
      setIsAdding(false);
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 3000);
    } finally {
      setSaving(false);
    }
  };

  const handleExportCsv = () => {
    const headers = [
      "Full Name",
      "Email",
      "Role",
      "Department",
      "Status",
      "Contract Type",
      "Monthly Salary (EUR)",
      "Leave Remaining",
      "Leave Total",
      "Start Date",
      "Manager",
    ];
    const rows = filteredEmployees.map((emp) =>
      [
        emp.fullName,
        emp.email,
        emp.role,
        emp.department,
        emp.status,
        emp.contractType,
        emp.monthlySalaryEur,
        emp.annualLeaveRemaining,
        emp.annualLeaveTotal,
        emp.startDate,
        emp.managerName ?? "",
      ]
        .map(escapeCsvCell)
        .join(",")
    );
    const csv = `\uFEFF${headers.map(escapeCsvCell).join(",")}\r\n${rows.join("\r\n")}`;
    downloadTextFile(
      `nordicsoft-roster-${new Date().toISOString().slice(0, 10)}.csv`,
      csv,
      "text/csv;charset=utf-8"
    );
    pushToast({
      tone: "success",
      title: dict.directory.csvExportedSuccess,
      description: `${filteredEmployees.length} ${dict.directory.colEmployee}`,
    });
  };

  const handleAddHardware = () => {
    if (!editing || !newHardwareName.trim()) return;
    const nextAsset: HardwareAsset = {
      id: `hw-${Date.now().toString(36)}`,
      name: newHardwareName.trim(),
      serialNumber: `SN-${Math.random().toString(36).slice(2, 7).toUpperCase()}`,
      returned: false,
    };
    setEditing({
      ...editing,
      hardware: [...editing.hardware, nextAsset],
    });
    setNewHardwareName("");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight text-[#0F172A]">
          {dict.directory.title}
        </h1>
        <p className="text-sm text-[#475569] max-w-3xl">{dict.directory.subtitle}</p>
      </div>

      {savedNotice && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-[#ECFDF5] px-4 py-2.5 text-sm font-medium text-[#047857]">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{dict.directory.savedToast}</span>
        </div>
      )}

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

        <div className="flex flex-wrap items-center gap-1.5">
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
          <button
            type="button"
            onClick={openCreator}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700 whitespace-nowrap shrink-0"
          >
            <UserPlus className="h-3.5 w-3.5" />
            <span>{dict.directory.addEmployeeBtn}</span>
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-[#0F172A] hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5 text-[#475569]" />
            <span>{dict.directory.exportCsvBtn}</span>
          </button>
        </div>
      </div>

      {/* Desktop Table */}
      <section className="hidden lg:block ui-card rounded-xl overflow-hidden">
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
                <th className="px-4 py-3 text-right">{dict.directory.colActions}</th>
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
                  <td className="px-4 py-3.5 align-top text-right">
                    <button
                      type="button"
                      onClick={() => openEditor(emp)}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-[#0F172A] hover:bg-slate-50 whitespace-nowrap shrink-0"
                    >
                      <Pencil className="h-3 w-3 text-[#2563EB]" />
                      <span>
                        {dict.directory.editBtn}
                        <span className="sr-only"> {emp.fullName}</span>
                      </span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Mobile & Tablet Cards */}
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:hidden">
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
              <button
                type="button"
                onClick={() => openEditor(emp)}
                className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-[#0F172A] hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                <Pencil className="h-3 w-3 text-[#2563EB]" />
                <span>
                  {dict.directory.editBtn}
                  <span className="sr-only"> {emp.fullName}</span>
                </span>
              </button>
            </div>
          </div>
        ))}
      </section>

      {/* Edit Employee Modal */}
      {editing && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-employee-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeModal();
          }}
        >
          <div className="ui-card w-full max-w-lg rounded-xl p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
              <div>
                <h2 id="edit-employee-title" className="text-lg font-semibold text-[#0F172A]">
                  {isAdding
                    ? dict.directory.addEmployeeTitle
                    : `${dict.directory.editTitle}: ${editing.fullName}`}
                </h2>
                {!isAdding && (
                  <p className="font-mono-tabular text-xs text-[#475569]">{editing.email}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  setEditing(null);
                  setIsAdding(false);
                }}
                aria-label={dict.common.close}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={(e) => void handleSaveEmployee(e)} className="mt-4 space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {isAdding && (
                  <>
                    <div className="space-y-1">
                      <label htmlFor="add-full-name" className="block text-xs font-medium text-[#0F172A]">
                        {dict.onboarding.fullName}
                      </label>
                      <input
                        id="add-full-name"
                        type="text"
                        required
                        value={editing.fullName}
                        onChange={(e) => setEditing({ ...editing, fullName: e.target.value })}
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-[#0F172A]"
                      />
                    </div>
                    <div className="space-y-1">
                      <label htmlFor="add-email" className="block text-xs font-medium text-[#0F172A]">
                        {dict.onboarding.email}
                      </label>
                      <input
                        id="add-email"
                        type="email"
                        required
                        value={editing.email}
                        onChange={(e) => setEditing({ ...editing, email: e.target.value })}
                        className="font-mono-tabular w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-[#0F172A]"
                      />
                    </div>
                  </>
                )}
                <div className="space-y-1 sm:col-span-2">
                  <label htmlFor="edit-role" className="block text-xs font-medium text-[#0F172A]">
                    {dict.onboarding.role}
                  </label>
                  <input
                    id="edit-role"
                    type="text"
                    required
                    value={editing.role}
                    onChange={(e) => setEditing({ ...editing, role: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-[#0F172A]"
                  />
                </div>

                <div className="space-y-1">
                  <label htmlFor="edit-dept" className="block text-xs font-medium text-[#0F172A]">
                    {dict.onboarding.department}
                  </label>
                  <select
                    id="edit-dept"
                    value={editing.department}
                    onChange={(e) =>
                      setEditing({ ...editing, department: e.target.value as Department })
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-[#0F172A]"
                  >
                    <option value="Engineering">Engineering</option>
                    <option value="Sales & Growth">Sales & Growth</option>
                    <option value="Operations & Finance">Operations & Finance</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label htmlFor="edit-status" className="block text-xs font-medium text-[#0F172A]">
                    {dict.directory.colStatus}
                  </label>
                  <select
                    id="edit-status"
                    value={editing.status}
                    onChange={(e) =>
                      setEditing({ ...editing, status: e.target.value as EmployeeStatus })
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-[#0F172A]"
                  >
                    <option value="active">{dict.directory.statusActive}</option>
                    <option value="onboarding">{dict.directory.statusOnboarding}</option>
                    <option value="on_maternity_leave">{dict.directory.statusMaternity}</option>
                    <option value="offboarded">{dict.directory.statusOffboarded}</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label htmlFor="edit-salary" className="block text-xs font-medium text-[#0F172A]">
                    {dict.onboarding.salaryEur}
                  </label>
                  <input
                    id="edit-salary"
                    type="number"
                    min={0}
                    required
                    value={editing.monthlySalaryEur}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        monthlySalaryEur: Number(e.target.value) || 0,
                      })
                    }
                    className="font-mono-tabular w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-[#0F172A]"
                  />
                </div>

                <div className="space-y-1">
                  <label htmlFor="edit-leave" className="block text-xs font-medium text-[#0F172A]">
                    {dict.directory.leaveRemainingLabel}
                  </label>
                  <input
                    id="edit-leave"
                    type="number"
                    min={0}
                    max={60}
                    required
                    value={editing.annualLeaveRemaining}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        annualLeaveRemaining: Number(e.target.value) || 0,
                      })
                    }
                    className="font-mono-tabular w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-[#0F172A]"
                  />
                </div>

                <div className="space-y-1 sm:col-span-2">
                  <label htmlFor="edit-manager" className="block text-xs font-medium text-[#0F172A]">
                    {dict.directory.managerLabel}
                  </label>
                  <input
                    id="edit-manager"
                    type="text"
                    value={editing.managerName ?? ""}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        managerName: e.target.value || undefined,
                      })
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-[#0F172A]"
                  />
                </div>
              </div>

              <div className="space-y-2 border-t border-slate-200 pt-3">
                <p className="text-xs font-semibold text-[#0F172A]">
                  {dict.directory.hardwareSection}
                </p>
                {editing.hardware.map((hw) => (
                  <label
                    key={hw.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-[#0F172A]"
                  >
                    <span className="min-w-0 truncate">
                      {hw.name} ({hw.serialNumber})
                    </span>
                    <span className="inline-flex items-center gap-1.5 shrink-0">
                      <input
                        type="checkbox"
                        checked={Boolean(hw.returned)}
                        onChange={(e) =>
                          setEditing({
                            ...editing,
                            hardware: editing.hardware.map((item) =>
                              item.id === hw.id
                                ? { ...item, returned: e.target.checked }
                                : item
                            ),
                          })
                        }
                        className="h-3.5 w-3.5 rounded border-slate-300 text-[#2563EB]"
                      />
                      <span>{dict.directory.hardwareReturned}</span>
                    </span>
                  </label>
                ))}

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newHardwareName}
                    onChange={(e) => setNewHardwareName(e.target.value)}
                    placeholder={dict.directory.addHardwarePlaceholder}
                    className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-[#0F172A]"
                  />
                  <button
                    type="button"
                    onClick={handleAddHardware}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-[#0F172A] hover:bg-slate-50 whitespace-nowrap shrink-0"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>+</span>
                  </button>
                </div>
              </div>

              <div className="flex justify-end gap-2 border-t border-slate-200 pt-4">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-[#0F172A] hover:bg-slate-50 whitespace-nowrap shrink-0"
                >
                  {dict.settings.closeBtn}
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-60 whitespace-nowrap shrink-0"
                >
                  {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>{saving ? dict.feedback.savingLabel : dict.directory.saveEmployeeBtn}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
