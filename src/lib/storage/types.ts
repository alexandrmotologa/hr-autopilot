import { z } from "zod";

export const LocaleSchema = z.enum(["en", "ro"]);
export type Locale = z.infer<typeof LocaleSchema>;

export const DepartmentSchema = z.enum([
  "Engineering",
  "Sales & Growth",
  "Operations & Finance",
]);
export type Department = z.infer<typeof DepartmentSchema>;

export const EmployeeStatusSchema = z.enum([
  "active",
  "onboarding",
  "on_maternity_leave",
  "offboarded",
]);
export type EmployeeStatus = z.infer<typeof EmployeeStatusSchema>;

export const ContractTypeSchema = z.enum(["Full-Time CIM", "B2B Contractor"]);
export type ContractType = z.infer<typeof ContractTypeSchema>;

export const HardwareAssetSchema = z.object({
  id: z.string(),
  name: z.string(),
  serialNumber: z.string(),
  returned: z.boolean().default(false),
});
export type HardwareAsset = z.infer<typeof HardwareAssetSchema>;

export const ProbationMilestoneSchema = z.object({
  id: z.string(),
  day: z.number().int().positive(),
  dueDate: z.string(),
  titleEn: z.string(),
  titleRo: z.string(),
  completed: z.boolean().default(false),
  completedAt: z.string().optional(),
});
export type ProbationMilestone = z.infer<typeof ProbationMilestoneSchema>;

export const TerminationReasonSchema = z.enum([
  "resignation",
  "mutual_agreement",
  "contract_end",
]);
export type TerminationReason = z.infer<typeof TerminationReasonSchema>;

export const LiquidationResultSchema = z.object({
  employeeId: z.string(),
  lastWorkingDay: z.string(),
  monthlySalaryEur: z.number(),
  dailyRateEur: z.number(),
  accruedDaysYtd: z.number(),
  usedDaysYtd: z.number(),
  unusedLeaveDays: z.number(),
  unusedLeavePayoutEur: z.number(),
  workedDaysInFinalMonth: z.number(),
  finalMonthTotalWorkingDays: z.number(),
  finalMonthSalaryEur: z.number(),
  totalSettlementEur: z.number(),
});
export type LiquidationResult = z.infer<typeof LiquidationResultSchema>;

export const EmployeeSchema = z.object({
  id: z.string(),
  fullName: z.string().min(2),
  email: z.string().email(),
  role: z.string().min(2),
  department: DepartmentSchema,
  monthlySalaryEur: z.number().nonnegative(),
  startDate: z.string(),
  status: EmployeeStatusSchema,
  contractType: ContractTypeSchema,
  annualLeaveTotal: z.number().nonnegative(),
  annualLeaveRemaining: z.number().nonnegative(),
  annualLeaveUsedYtd: z.number().nonnegative().default(0),
  managerName: z.string().optional(),
  tools: z.array(z.string()),
  hardware: z.array(HardwareAssetSchema),
  skills: z.array(z.string()).default([]),
  probationEndDate: z.string().optional(),
  probationMilestones: z.array(ProbationMilestoneSchema).default([]),
  offboardedAt: z.string().optional(),
  terminationReason: TerminationReasonSchema.optional(),
  lastWorkingDay: z.string().optional(),
  liquidationSummary: LiquidationResultSchema.optional(),
});
export type Employee = z.infer<typeof EmployeeSchema>;

export const AiEngineUsedSchema = z.enum([
  "openai",
  "anthropic",
  "gemini",
  "deterministic-fallback",
]);
export type AiEngineUsed = z.infer<typeof AiEngineUsedSchema>;

export type AiNoticeReason =
  | "rate_limit_2m"
  | "rate_limit_daily"
  | "provider_quota"
  | "provider_auth"
  | "provider_unavailable";

export const ParsedCandidateSchema = z.object({
  fullName: z.string().min(2),
  email: z.string().email(),
  role: z.string().min(2),
  department: DepartmentSchema,
  monthlySalaryEur: z.number().positive(),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  contractType: ContractTypeSchema,
  skills: z.array(z.string()).min(1),
  summaryEn: z.string(),
  summaryRo: z.string(),
});
export type ParsedCandidate = z.infer<typeof ParsedCandidateSchema>;

export interface BudgetBandCheck {
  withinBand: boolean;
  minEur: number;
  maxEur: number;
  status: "within_band" | "above_band" | "below_band";
}

export interface OnboardingTask {
  id: string;
  titleEn: string;
  titleRo: string;
  owner: "System Auto-Queued" | "IT / Manager Confirm";
  category: "account" | "hardware" | "hr";
  completed: boolean;
  automated: boolean;
}

export const LeaveTypeSchema = z.enum(["annual", "medical", "unpaid", "parental"]);
export type LeaveType = z.infer<typeof LeaveTypeSchema>;

export const LeaveStatusSchema = z.enum(["pending", "approved", "rejected"]);
export type LeaveStatus = z.infer<typeof LeaveStatusSchema>;

export const LeaveVerdictSchema = z.enum([
  "AUTO_ELIGIBLE",
  "NEEDS_MANAGER_REVIEW",
  "INSUFFICIENT_BALANCE",
]);
export type LeaveVerdict = z.infer<typeof LeaveVerdictSchema>;

export const ParsedLeaveInputSchema = z.object({
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  leaveType: LeaveTypeSchema,
  reason: z.string().min(2),
  detectedEmployeeName: z.string().optional(),
});
export type ParsedLeaveInput = z.infer<typeof ParsedLeaveInputSchema>;

export const SuggestedDateWindowSchema = z.object({
  startDate: z.string(),
  endDate: z.string(),
  businessDays: z.number().int().positive(),
  coveragePercent: z.number(),
});
export type SuggestedDateWindow = z.infer<typeof SuggestedDateWindowSchema>;

export const LeaveRequestSchema = z.object({
  id: z.string(),
  employeeId: z.string(),
  employeeName: z.string(),
  department: DepartmentSchema,
  leaveType: LeaveTypeSchema,
  startDate: z.string(),
  endDate: z.string(),
  businessDays: z.number().int().nonnegative(),
  reason: z.string(),
  submittedVia: z.enum(["manager_console", "employee_self_service", "slash_command"]),
  status: LeaveStatusSchema,
  verdict: LeaveVerdictSchema,
  balanceBefore: z.number(),
  balanceAfter: z.number(),
  overlapCount: z.number().int().nonnegative(),
  overlappingEmployeeNames: z.array(z.string()),
  coveragePercent: z.number(),
  suggestedDates: z.array(SuggestedDateWindowSchema).default([]),
  decisionNote: z.string().optional(),
  decidedBy: z.string().optional(),
  decidedAt: z.string().optional(),
  createdAt: z.string(),
});
export type LeaveRequest = z.infer<typeof LeaveRequestSchema>;

export const OffboardingTaskSchema = z.object({
  id: z.string(),
  titleEn: z.string(),
  titleRo: z.string(),
  phase: z.enum(["auto_scheduled_1800", "human_verification"]),
  assetId: z.string().optional(),
  completed: z.boolean(),
  automated: z.boolean(),
});
export type OffboardingTask = z.infer<typeof OffboardingTaskSchema>;

export const AuditActorSchema = z.enum([
  "AI_AUTOPILOT",
  "HUMAN_APPROVED",
  "HUMAN_REJECTED",
  "SYSTEM_RULE",
]);
export type AuditActor = z.infer<typeof AuditActorSchema>;

export const WorkflowKindSchema = z.enum([
  "onboarding",
  "leave",
  "offboarding",
  "system",
]);
export type WorkflowKind = z.infer<typeof WorkflowKindSchema>;

export const AuditEventSchema = z.object({
  id: z.string(),
  timestamp: z.string(),
  actor: AuditActorSchema,
  actorName: z.string(),
  workflow: WorkflowKindSchema,
  summaryEn: z.string(),
  summaryRo: z.string(),
  minutesSaved: z.number().nonnegative(),
});
export type AuditEvent = z.infer<typeof AuditEventSchema>;

export const OutboxChannelSchema = z.enum(["slack", "email", "webhook"]);
export type OutboxChannel = z.infer<typeof OutboxChannelSchema>;

export const OutboxMessageSchema = z.object({
  id: z.string(),
  timestamp: z.string(),
  channel: OutboxChannelSchema,
  recipient: z.string(),
  subject: z.string(),
  subjectRo: z.string().optional(),
  bodyPreview: z.string(),
  bodyPreviewRo: z.string().optional(),
  payloadJson: z.record(z.unknown()),
  deliveryStatus: z.enum(["logged_local", "delivered", "failed"]),
  webhookStatusCode: z.number().optional(),
  workflow: WorkflowKindSchema,
});
export type OutboxMessage = z.infer<typeof OutboxMessageSchema>;

export const SalaryBandSchema = z.object({
  min: z.number().positive(),
  max: z.number().positive(),
});

export const DepartmentSalaryBandsSchema = z.object({
  Engineering: SalaryBandSchema,
  "Sales & Growth": SalaryBandSchema,
  "Operations & Finance": SalaryBandSchema,
});

export const CompanyPolicySchema = z.object({
  companyName: z.string(),
  annualLeaveStandardDays: z.number().int().min(10).max(40),
  coverageWarningThresholdPercent: z.number().int().min(30).max(100),
  dailyDivisor: z.number().positive(),
  probationDays: z.number().int().min(30).max(180),
  departmentSalaryBands: DepartmentSalaryBandsSchema,
});
export type CompanyPolicy = z.infer<typeof CompanyPolicySchema>;

export const AiProviderChoiceSchema = z.enum([
  "auto",
  "openai",
  "anthropic",
  "gemini",
  "deterministic",
]);
export type AiProviderChoice = z.infer<typeof AiProviderChoiceSchema>;

export interface AiSettings {
  provider: AiProviderChoice;
  apiKey: string;
  model: string;
  webhookUrl: string;
}

export const HrAppStateSchema = z.object({
  version: z.literal(1),
  locale: LocaleSchema,
  employees: z.array(EmployeeSchema),
  leaveRequests: z.array(LeaveRequestSchema),
  auditLog: z.array(AuditEventSchema),
  outbox: z.array(OutboxMessageSchema),
  policy: CompanyPolicySchema,
  metrics: z.object({
    automatedTasksCount: z.number().int().nonnegative(),
    minutesSavedTotal: z.number().nonnegative(),
  }),
});
export type HrAppState = z.infer<typeof HrAppStateSchema>;

export interface CandidatePreset {
  id: string;
  labelEn: string;
  labelRo: string;
  rawText: string;
  rawTextRo?: string;
}

export interface LeavePreset {
  id: string;
  employeeId: string;
  labelEn: string;
  labelRo: string;
  rawTextEn: string;
  rawTextRo: string;
  kind: "conflict" | "clean";
}

export interface HrDataStore {
  loadState(): HrAppState;
  saveState(state: HrAppState): void;
  resetState(): HrAppState;
  getEmployees(): Employee[];
  createEmployee(employee: Employee): HrAppState;
  updateEmployee(employee: Employee): HrAppState;
  listLeaveRequests(): LeaveRequest[];
  submitLeaveRequest(request: LeaveRequest): HrAppState;
  decideLeaveRequest(
    requestId: string,
    decision: "approved" | "rejected",
    decidedBy: string,
    decisionNote?: string
  ): HrAppState;
  completeOffboarding(
    employeeId: string,
    reason: TerminationReason,
    lastWorkingDay: string,
    liquidation: LiquidationResult
  ): HrAppState;
  appendAuditEvent(event: AuditEvent): HrAppState;
  appendOutboxMessage(message: OutboxMessage): HrAppState;
}
