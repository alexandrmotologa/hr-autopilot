export interface Dictionary {
  appName: string;
  companyBadge: string;
  nav: {
    commandCenter: string;
    onboarding: string;
    leave: string;
    offboarding: string;
    directory: string;
  };
  header: {
    aiFallback: string;
    aiLive: string;
    storageSupabase: string;
    storageLocal: string;
    rateLimitNotice: string;
    rateLimitTitle2m: string;
    rateLimitTitleDaily: string;
    rateLimitBody: string;
    providerQuotaTitle: string;
    providerQuotaBody: string;
    providerAuthTitle: string;
    providerAuthBody: string;
    providerUnavailableTitle: string;
    providerUnavailableBody: string;
    rateLimitDismiss: string;
    skipToMain: string;
    resetDemo: string;
    resetDone: string;
    demoGuide: string;
    settings: string;
    hrAssistant: string;
  };
  badges: {
    autoAi: string;
    humanGate: string;
    humanApproved: string;
    humanRejected: string;
    systemRule: string;
  };
  dashboard: {
    title: string;
    subtitle: string;
    activeEmployees: string;
    maternityCountNote: string;
    pendingApprovals: string;
    pendingApprovalsAction: string;
    automatedTasks: string;
    hoursSavedLabel: string;
    teamCoverageToday: string;
    coverageHealthy: string;
    coverageOk: string;
    matrixTitle: string;
    colProcess: string;
    colAutomated: string;
    colHuman: string;
    colTimeSaved: string;
    matrixRows: {
      onboarding: { process: string; automated: string; human: string; saved: string };
      leave: { process: string; automated: string; human: string; saved: string };
      offboarding: { process: string; automated: string; human: string; saved: string };
    };
    probationTitle: string;
    probationEmpty: string;
    markComplete: string;
    completedLabel: string;
    dueLabel: string;
    endsLabel: string;
    outboxTitle: string;
    auditTitle: string;
    noOutbox: string;
    noAudit: string;
    minutesSavedShort: string;
  };
  onboarding: {
    title: string;
    subtitle: string;
    stepIntakeTitle: string;
    presetsLabel: string;
    rawLabel: string;
    rawPlaceholder: string;
    analyzeBtn: string;
    analyzingBtn: string;
    uploadLabel: string;
    uploadHint: string;
    uploadingBtn: string;
    emptyInputBadge: string;
    clearInputBtn: string;
    emptyStateTitle: string;
    emptyStateDesc: string;
    readyToAnalyzeTitle: string;
    readyToAnalyzeDesc: string;
    stepReviewTitle: string;
    fullName: string;
    email: string;
    role: string;
    department: string;
    salaryEur: string;
    startDate: string;
    contractType: string;
    skills: string;
    budgetWithin: string;
    budgetAbove: string;
    budgetBelow: string;
    tabOffer: string;
    tabTasks: string;
    printOffer: string;
    downloadTxt: string;
    downloadMd: string;
    taskOwnerAuto: string;
    taskOwnerHuman: string;
    humanGateTitle: string;
    humanGateDesc: string;
    approveBtn: string;
    approvedBanner: string;
    viewInDirectory: string;
    engineTag: string;
    equipmentKitLabel: string;
    kitMac: string;
    kitThinkpad: string;
    kitByod: string;
  };
  leave: {
    title: string;
    subtitle: string;
    modeManager: string;
    modeEmployee: string;
    employeeSelect: string;
    presetsLabel: string;
    inputLabel: string;
    inputPlaceholder: string;
    checkBtn: string;
    checkingBtn: string;
    submitRequestBtn: string;
    evaluationTitle: string;
    parsedDates: string;
    workingDays: string;
    excludedHolidays: string;
    balanceCheck: string;
    daysAvailable: string;
    daysRemainingAfter: string;
    insufficientBalance: string;
    splitSuggestionPaidAndUnpaid: string;
    splitSuggestionZeroPaid: string;
    switchUnpaidBtn: string;
    capPaidBtn: string;
    teamOverlap: string;
    noOverlap: string;
    overlapWith: string;
    coverageLabel: string;
    thresholdLabel: string;
    suggestedWindows: string;
    applyDates: string;
    verdictAuto: string;
    verdictReview: string;
    verdictInsufficient: string;
    queueTitle: string;
    filterAll: string;
    filterPending: string;
    approveBtn: string;
    rejectBtn: string;
    rejectWithSuggestionBtn: string;
    downloadIcsBtn: string;
    calendarTitle: string;
    calendarMonthAug: string;
    calendarMonthSep: string;
    statusPending: string;
    statusApproved: string;
    statusRejected: string;
    submittedViaLabel: string;
    selfServiceFeedback: string;
    noRequests: string;
    manualEntryToggle: string;
    naturalEntryToggle: string;
    leaveTypeLabel: string;
    typeAnnual: string;
    typeSick: string;
    typeUnpaid: string;
    startDateLabel: string;
    endDateLabel: string;
    reasonLabel: string;
    calendarPrevBtn: string;
    calendarNextBtn: string;
    calendarOutsideLabel: string;
  };
  offboarding: {
    title: string;
    subtitle: string;
    selectEmployee: string;
    reasonLabel: string;
    reasonResignation: string;
    reasonMutual: string;
    reasonContractEnd: string;
    lastDayLabel: string;
    notesLabel: string;
    notesPlaceholder: string;
    generateDraftBtn: string;
    generatingBtn: string;
    liquidationTitle: string;
    monthlySalary: string;
    dailyRate: string;
    accruedYtd: string;
    accruedNote: string;
    usedYtd: string;
    unusedDays: string;
    unusedLeavePayout: string;
    finalMonthSalary: string;
    totalSettlement: string;
    revocationTitle: string;
    phaseAuto: string;
    phaseHuman: string;
    noticeTitle: string;
    printNotice: string;
    downloadTxt: string;
    downloadMd: string;
    humanGateTitle: string;
    humanGateWarning: string;
    finalizeBtn: string;
    finalizedBanner: string;
    noActiveEmployees: string;
  };
  directory: {
    title: string;
    subtitle: string;
    searchPlaceholder: string;
    allDepartments: string;
    colEmployee: string;
    colRoleDept: string;
    colStatus: string;
    colLeave: string;
    colSalary: string;
    colAssets: string;
    statusActive: string;
    statusOnboarding: string;
    statusMaternity: string;
    statusOffboarded: string;
    policyTitle: string;
    policyAnnualLeave: string;
    policyCoverageThreshold: string;
    policyDailyDivisor: string;
    policyProbation: string;
    salaryBandsTitle: string;
    daysUnit: string;
    colActions: string;
    editBtn: string;
    editTitle: string;
    managerLabel: string;
    leaveRemainingLabel: string;
    hardwareSection: string;
    hardwareReturned: string;
    addHardwarePlaceholder: string;
    saveEmployeeBtn: string;
    savedToast: string;
    addEmployeeBtn: string;
    addEmployeeTitle: string;
    exportCsvBtn: string;
    csvExportedSuccess: string;
    employeeAddedSuccess: string;
    startDateLabel: string;
  };
  settings: {
    title: string;
    subtitle: string;
    policySectionTitle: string;
    annualDaysLabel: string;
    coverageThresholdLabel: string;
    probationDaysLabel: string;
    salaryBandsToggle: string;
    minEur: string;
    maxEur: string;
    webhookLabel: string;
    webhookPlaceholder: string;
    webhookHint: string;
    saveBtn: string;
    closeBtn: string;
  };
  guide: {
    title: string;
    subtitle: string;
    step1Title: string;
    step1Desc: string;
    step2Title: string;
    step2Desc: string;
    step3Title: string;
    step3Desc: string;
    step4Title: string;
    step4Desc: string;
    openRoute: string;
  };
  assistant: {
    title: string;
    subtitle: string;
    placeholder: string;
    sendBtn: string;
    quickPromptsLabel: string;
    quickPrompts: string[];
    factsLabel: string;
  };
  common: {
    close: string;
    days: string;
    eurPerMonth: string;
    status: string;
    channel: string;
    recipient: string;
    payloadPreview: string;
    delivered: string;
    loggedLocal: string;
    failed: string;
  };
  feedback: {
    savingLabel: string;
    cvUploadTitle: string;
    cvUploadSteps: string[];
    cvTextTitle: string;
    cvTextSteps: string[];
    leaveCheckTitle: string;
    leaveCheckSteps: string[];
    offboardingDraftTitle: string;
    offboardingDraftSteps: string[];
    dismissToast: string;
    localeSwitchedEn: string;
    localeSwitchedRo: string;
    resetSuccess: string;
    settingsSaved: string;
    milestoneCompleted: string;
    presetLoaded: string;
    cvUploadedSuccess: string;
    cvAnalyzedSuccess: string;
    offerApprovedSuccess: string;
    leavePresetLoaded: string;
    leaveCheckedAuto: string;
    leaveCheckedReview: string;
    leaveAltApplied: string;
    leaveUnpaidSwitched: string;
    leaveCappedToPaid: string;
    leaveSubmittedSuccess: string;
    leaveApprovedSuccess: string;
    leaveRejectedSuccess: string;
    icsDownloadedSuccess: string;
    offboardingDraftSuccess: string;
    offboardingFinalizedSuccess: string;
    directoryUpdatedSuccess: string;
    docPrinted: string;
    docDownloadedTxt: string;
    docDownloadedMd: string;
    errorAnalyzeCandidate: string;
    errorAnalyzeNetwork: string;
    errorUploadCv: string;
    errorUploadNetwork: string;
    errorParseLeave: string;
    errorLeaveNetwork: string;
  };
}

export const en: Dictionary = {
  appName: "HR Autopilot",
  companyBadge: "NordicSoft Operations",
  nav: {
    commandCenter: "Command Center",
    onboarding: "Onboarding",
    leave: "Leave & Calendar",
    offboarding: "Offboarding",
    directory: "Directory & Policy",
  },
  header: {
    aiFallback: "Rules + NLP Fallback",
    aiLive: "Live LLM Connected",
    storageSupabase: "Supabase Cloud",
    storageLocal: "Local Sandbox",
    rateLimitNotice: "AI limit reached (5 / 2 min). Switched to deterministic engine.",
    rateLimitTitle2m: "AI Burst Limit Reached (5 / 2 min)",
    rateLimitTitleDaily: "Daily AI Limit Reached (25 / day)",
    rateLimitBody: "Running on deterministic parser automatically. AI resets in",
    providerQuotaTitle: "AI Provider Quota Reached (429)",
    providerQuotaBody:
      "The upstream LLM key hit its external API limit or quota. Continuing automatically on the deterministic engine.",
    providerAuthTitle: "LLM API Key Rejected (401/403)",
    providerAuthBody:
      "Check the server API key configuration. Continuing automatically on the deterministic engine.",
    providerUnavailableTitle: "AI Provider Temporarily Unavailable",
    providerUnavailableBody:
      "The upstream LLM timed out or returned 5xx. Continuing automatically on the deterministic engine.",
    rateLimitDismiss: "Dismiss notice",
    skipToMain: "Skip to main content",
    resetDemo: "Reset Demo Data",
    resetDone: "Demo data restored",
    demoGuide: "2-Min Demo Guide",
    settings: "Settings",
    hrAssistant: "HR Q&A",
  },
  badges: {
    autoAi: "AUTO (AI / Rules)",
    humanGate: "HUMAN APPROVAL",
    humanApproved: "HUMAN APPROVED",
    humanRejected: "HUMAN REJECTED",
    systemRule: "SYSTEM RULE",
  },
  dashboard: {
    title: "Operations Command Center",
    subtitle:
      "Automated HR workflows running with strict human approval gates for compensation, leave conflicts, and final exits.",
    activeEmployees: "Active Headcount",
    maternityCountNote: "on maternity leave",
    pendingApprovals: "Pending Approvals",
    pendingApprovalsAction: "Review leave queue",
    automatedTasks: "Automated Actions",
    hoursSavedLabel: "HR hours saved",
    teamCoverageToday: "Aug Peak Coverage",
    coverageHealthy: "Engineering overlap window flagged",
    coverageOk: "Within policy threshold",
    matrixTitle: "Autopilot vs. Human Responsibility Matrix",
    colProcess: "HR Process",
    colAutomated: "Executed Automatically (AI & Rules)",
    colHuman: "Human Approval Gate",
    colTimeSaved: "Avg Saved",
    matrixRows: {
      onboarding: {
        process: "Hiring & Onboarding",
        automated:
          "Extracts CV fields, checks department salary band, drafts offer letter, and queues IT & Slack provisioning.",
        human: "Confirms final salary and start date, then clicks Approve Offer.",
        saved: "~90 min / hire",
      },
      leave: {
        process: "Leave & Coverage",
        automated:
          "Parses natural-language dates (EN/RO), excludes weekends & MD holidays, checks balance and team overlap.",
        human: "Reviews team coverage warning and approves or suggests alternative dates.",
        saved: "~20 min / req",
      },
      offboarding: {
        process: "Offboarding & Exit",
        automated:
          "Computes pro-rata unused leave payout (salary / 21.75), schedules 18:00 SSO revocation, drafts exit notice.",
        human: "Verifies physical hardware return and signs off final liquidation.",
        saved: "~65 min / exit",
      },
    },
    probationTitle: "Probation Milestones",
    probationEmpty: "No active probation milestones pending.",
    markComplete: "Complete Check-In",
    completedLabel: "Completed",
    dueLabel: "Due",
    endsLabel: "Ends",
    outboxTitle: "Integration Outbox (Slack, Email & Webhooks)",
    auditTitle: "Human & Autopilot Audit Trail",
    noOutbox: "No outbound events logged yet.",
    noAudit: "No audit events recorded yet.",
    minutesSavedShort: "min saved",
  },
  onboarding: {
    title: "Hiring & Onboarding Autopilot",
    subtitle:
      "Paste candidate notes or load a preset to extract profile data, validate budget bands, draft an offer, and queue IT setup.",
    stepIntakeTitle: "Candidate Intake",
    presetsLabel: "Load Sample CV",
    rawLabel: "Raw CV, LinkedIn Export, or Recruiter Notes",
    rawPlaceholder: "Paste candidate details (name, role, salary in EUR, start date, skills)...",
    analyzeBtn: "Analyze & Draft Onboarding",
    analyzingBtn: "Analyzing...",
    uploadLabel: "Upload CV (PDF, DOCX, TXT)",
    uploadHint: "Drag & drop or choose file (max 4 MB) to extract & analyze.",
    uploadingBtn: "Extracting CV...",
    emptyInputBadge: "Empty input",
    clearInputBtn: "Clear",
    emptyStateTitle: "No candidate CV loaded yet",
    emptyStateDesc:
      "Upload a CV file (PDF, DOCX, TXT), select one of the «Load Sample CV» presets above, or paste candidate text to generate the structured profile, offer letter, and IT onboarding tasks.",
    readyToAnalyzeTitle: "Candidate text ready for analysis",
    readyToAnalyzeDesc:
      "Click «Analyze & Draft Onboarding» above to extract structured fields, validate the department salary band, and prepare the offer pack.",
    stepReviewTitle: "Structured Review & Generated Pack",
    fullName: "Full Name",
    email: "Corporate Email",
    role: "Target Role",
    department: "Department",
    salaryEur: "Monthly Gross Salary (EUR)",
    startDate: "Start Date",
    contractType: "Contract Type",
    skills: "Validated Skills",
    budgetWithin: "Within department budget band",
    budgetAbove: "Above department budget band (requires VP sign-off)",
    budgetBelow: "Below department minimum band",
    tabOffer: "Offer Letter Preview",
    tabTasks: "IT & HR Provisioning Tasks",
    printOffer: "Print A4 Offer",
    downloadTxt: "Download .TXT",
    downloadMd: "Download .MD",
    taskOwnerAuto: "System Auto-Queued",
    taskOwnerHuman: "IT / Manager Confirm",
    humanGateTitle: "Manager Approval Gate",
    humanGateDesc:
      "Confirm compensation and start date above, then approve to create the live employee record and dispatch Slack & Email notifications.",
    approveBtn: "Approve & Launch Onboarding",
    approvedBanner: "Employee created and onboarding notifications dispatched.",
    viewInDirectory: "View in Directory",
    engineTag: "Parser",
    equipmentKitLabel: "Workstation Kit",
    kitMac: "MacBook Pro 14 M3 + Keycard",
    kitThinkpad: "ThinkPad X1 Carbon + YubiKey",
    kitByod: "Remote / BYOD (Own Laptop)",
  },
  leave: {
    title: "Leave Requests & Team Overlap Engine",
    subtitle:
      "Parse natural-language requests in English or Romanian, calculate working days excluding Moldova holidays, and detect department coverage drops.",
    modeManager: "Manager Console",
    modeEmployee: "Employee Self-Service",
    employeeSelect: "Employee",
    presetsLabel: "Quick Demo Scenarios",
    inputLabel: "Natural-Language Request or Slash Command",
    inputPlaceholder:
      "e.g. Need annual leave Aug 10 - Aug 14 for family trip, or /leave Sept 21 - Sept 23",
    checkBtn: "Check Eligibility & Overlaps",
    checkingBtn: "Evaluating...",
    submitRequestBtn: "Submit to Approval Queue",
    evaluationTitle: "Automated Eligibility & Overlap Analysis",
    parsedDates: "Requested Period",
    workingDays: "Business Days",
    excludedHolidays: "Excluded Public Holidays",
    balanceCheck: "Leave Balance Check",
    daysAvailable: "available",
    daysRemainingAfter: "remaining after request",
    insufficientBalance: "Insufficient balance for requested days",
    splitSuggestionPaidAndUnpaid:
      "Auto suggestion: {paid} paid annual days (from balance) + {unpaid} unpaid days (personal leave).",
    splitSuggestionZeroPaid:
      "Paid annual balance is 0 days. This request can only be submitted as unpaid leave.",
    switchUnpaidBtn: "Switch to Unpaid Leave",
    capPaidBtn: "Cap to {paid} Paid Days",
    teamOverlap: "Department Overlap & Coverage",
    noOverlap: "No conflicting absences in department",
    overlapWith: "Overlaps with",
    coverageLabel: "Team Coverage",
    thresholdLabel: "Policy minimum",
    suggestedWindows: "Conflict-Free Alternative Windows",
    applyDates: "Apply Dates",
    verdictAuto: "AUTO_ELIGIBLE (Low Risk)",
    verdictReview: "NEEDS_MANAGER_REVIEW (Coverage Alert)",
    verdictInsufficient: "INSUFFICIENT_BALANCE",
    queueTitle: "Approval Queue",
    filterAll: "All Requests",
    filterPending: "Pending Only",
    approveBtn: "Approve Leave",
    rejectBtn: "Reject",
    rejectWithSuggestionBtn: "Reject & Suggest Alt Dates",
    downloadIcsBtn: "Download .ICS",
    calendarTitle: "Department Leave Timeline (Aug - Sep 2026)",
    calendarMonthAug: "August 2026",
    calendarMonthSep: "September 2026",
    statusPending: "Pending",
    statusApproved: "Approved",
    statusRejected: "Rejected",
    submittedViaLabel: "Channel",
    selfServiceFeedback:
      "Self-service request submitted. Automated conflict check attached for your manager.",
    noRequests: "No leave requests match this filter.",
    manualEntryToggle: "Pick dates directly",
    naturalEntryToggle: "Use natural language / AI",
    leaveTypeLabel: "Leave Type",
    typeAnnual: "Annual Paid Leave",
    typeSick: "Medical / Sick Leave",
    typeUnpaid: "Unpaid Leave",
    startDateLabel: "Start Date",
    endDateLabel: "End Date",
    reasonLabel: "Reason (optional)",
    calendarPrevBtn: "Previous 2 months",
    calendarNextBtn: "Next 2 months",
    calendarOutsideLabel: "Outside window",
  },
  offboarding: {
    title: "Employee Offboarding & Liquidation",
    subtitle:
      "Calculate pro-rata unused leave compensation, schedule automated 18:00 IT access revocation, and verify physical asset returns.",
    selectEmployee: "Select Active Employee",
    reasonLabel: "Termination Reason",
    reasonResignation: "Resignation",
    reasonMutual: "Mutual Agreement",
    reasonContractEnd: "Contract End",
    lastDayLabel: "Last Working Day",
    notesLabel: "Handover Notes",
    notesPlaceholder: "Client transition, repository handover, or payroll remarks...",
    generateDraftBtn: "Recalculate & Draft Exit Pack",
    generatingBtn: "Generating...",
    liquidationTitle: "Automated Financial Liquidation",
    monthlySalary: "Monthly Base Salary",
    dailyRate: "Daily Rate (Salary / 21.75)",
    accruedYtd: "Accrued Leave YTD",
    accruedNote: "Pro-rated to {date} out of {total} days/yr (full annual balance: {remaining} days)",
    usedYtd: "Used Leave YTD",
    unusedDays: "Unused Compensable Days",
    unusedLeavePayout: "Unused Leave Payout",
    finalMonthSalary: "Final Month Pro-Rata Salary",
    totalSettlement: "Total Gross Settlement",
    revocationTitle: "Security & Hardware Checklist",
    phaseAuto: "Auto-Scheduled on Last Day 18:00",
    phaseHuman: "Human Verification Required",
    noticeTitle: "Exit & Liquidation Notice Preview",
    printNotice: "Print A4 Notice",
    downloadTxt: "Download .TXT",
    downloadMd: "Download .MD",
    humanGateTitle: "Final Exit Sign-Off",
    humanGateWarning:
      "Confirm all hardware returns and signed handover checks before finalizing.",
    finalizeBtn: "Finalize Offboarding",
    finalizedBanner:
      "Offboarding finalized. Employee archived, IT revocations queued, and Finance notified.",
    noActiveEmployees: "All demo employees have been offboarded. Reset demo data to test again.",
  },
  directory: {
    title: "Employee Directory & Company Policy",
    subtitle:
      "Live company roster reflecting every onboarding approval, leave deduction, probation milestone, and offboarding event.",
    searchPlaceholder: "Search by name, role, or email...",
    allDepartments: "All Departments",
    colEmployee: "Employee",
    colRoleDept: "Role & Department",
    colStatus: "Status",
    colLeave: "Leave Balance",
    colSalary: "Monthly Gross",
    colAssets: "Systems & Hardware",
    statusActive: "Active",
    statusOnboarding: "Onboarding",
    statusMaternity: "Maternity Leave",
    statusOffboarded: "Offboarded",
    policyTitle: "Active HR Policy Rules",
    policyAnnualLeave: "Standard Annual Leave",
    policyCoverageThreshold: "Minimum Team Coverage",
    policyDailyDivisor: "Liquidation Daily Divisor",
    policyProbation: "Probation Period",
    salaryBandsTitle: "Department Salary Bands (EUR)",
    daysUnit: "days",
    colActions: "Actions",
    editBtn: "Edit",
    editTitle: "Edit Employee Record",
    managerLabel: "Manager",
    leaveRemainingLabel: "Leave Balance (Days)",
    hardwareSection: "Assigned Hardware & Return State",
    hardwareReturned: "Returned",
    addHardwarePlaceholder: "Device name (e.g. Monitor 27)",
    saveEmployeeBtn: "Save Changes",
    savedToast: "Employee record updated.",
    addEmployeeBtn: "Add Employee",
    addEmployeeTitle: "Add New Employee",
    exportCsvBtn: "Export CSV",
    csvExportedSuccess: "Team directory exported (.CSV)",
    employeeAddedSuccess: "Employee added to directory",
    startDateLabel: "Start Date",
  },
  settings: {
    title: "Company Policy & Webhook Settings",
    subtitle:
      "Configure leave rules, coverage thresholds, salary bands, and the Outbox webhook. The AI engine runs automatically on the server configuration.",
    policySectionTitle: "Company Leave Policy & Outbox Webhook",
    annualDaysLabel: "Standard Annual Leave (Days)",
    coverageThresholdLabel: "Min Coverage Warning Threshold (%)",
    probationDaysLabel: "Probation Period (Days)",
    salaryBandsToggle: "Department Salary Bands (EUR / month)",
    minEur: "Min EUR",
    maxEur: "Max EUR",
    webhookLabel: "Real Webhook URL (Slack / Discord / JSON Endpoint, optional)",
    webhookPlaceholder: "https://hooks.slack.com/services/...",
    webhookHint:
      "When set, Outbox notifications also dispatch a real HTTP POST request.",
    saveBtn: "Save Settings",
    closeBtn: "Cancel",
  },
  guide: {
    title: "2-Minute Walkthrough Guide",
    subtitle: "Follow these four checkpoints to demonstrate every workflow end-to-end.",
    step1Title: "1. Command Center Overview",
    step1Desc:
      "Review active headcount (11 active + 1 on maternity leave) and the Autopilot vs. Human Responsibility matrix.",
    step2Title: "2. Hiring & Onboarding",
    step2Desc:
      "Load a sample CV, run AI extraction, review the offer letter & IT tasks, then click Approve & Launch Onboarding.",
    step3Title: "3. Leave Overlap Detection",
    step3Desc:
      "Run Vladislav Aug 10-14 to trigger the 40% Engineering coverage alert, inspect alternative dates, then approve or reject.",
    step4Title: "4. Offboarding & Liquidation",
    step4Desc:
      "Select Cristina Bivol, inspect the automatic unused-leave payout, confirm hardware return checkboxes, and finalize exit.",
    openRoute: "Open",
  },
  assistant: {
    title: "Live HR Policy & Balance Assistant",
    subtitle: "Answers strictly from live company roster and policy rules.",
    placeholder: "Ask about balances, Aug 10-14 overlaps, hardware, or liquidation...",
    sendBtn: "Ask",
    quickPromptsLabel: "Sample Questions",
    quickPrompts: [
      "How many leave days does Vladislav Rusu have left?",
      "Can Vladislav take leave Aug 10-14?",
      "Who is on maternity leave?",
      "What is the liquidation payout for Cristina Bivol?",
    ],
    factsLabel: "Grounded in live state",
  },
  common: {
    close: "Close",
    days: "days",
    eurPerMonth: "EUR / mo",
    status: "Status",
    channel: "Channel",
    recipient: "Recipient",
    payloadPreview: "JSON Payload",
    delivered: "Delivered",
    loggedLocal: "Logged in Outbox",
    failed: "Delivery Failed",
  },
  feedback: {
    savingLabel: "Saving...",
    cvUploadTitle: "Extracting CV document and structuring onboarding profile...",
    cvUploadSteps: [
      "Reading document text (PDF / DOCX / TXT)",
      "Extracting candidate fields, salary, and skills with AI",
      "Checking department pay band & preparing IT tasks",
    ],
    cvTextTitle: "Analyzing candidate notes with AI...",
    cvTextSteps: [
      "Parsing role, compensation, and start date",
      "Validating salary range & generating offer letter + IT tasks",
    ],
    leaveCheckTitle: "Checking calendar rules and team coverage...",
    leaveCheckSteps: [
      "Parsing requested dates and excluding Moldova public holidays",
      "Calculating department overlap and alternative windows",
    ],
    offboardingDraftTitle: "Recalculating settlement and handover summary...",
    offboardingDraftSteps: [
      "Computing unused leave compensation and pro-rata salary",
      "Drafting handover checklist and termination notice",
    ],
    dismissToast: "Dismiss notification",
    localeSwitchedEn: "Interface switched to English",
    localeSwitchedRo: "Interfața comutată în Română",
    resetSuccess: "Demo workspace reset to clean initial state",
    settingsSaved: "AI settings and company policies saved",
    milestoneCompleted: "Probation stage marked as completed",
    presetLoaded: "Sample CV loaded into editor",
    cvUploadedSuccess: "CV uploaded and structured automatically",
    cvAnalyzedSuccess: "Candidate profile & onboarding package ready",
    offerApprovedSuccess: "Employee added and notifications dispatched",
    leavePresetLoaded: "Leave scenario loaded",
    leaveCheckedAuto: "Eligible automatically with sufficient team coverage",
    leaveCheckedReview: "Team overlap detected - review required",
    leaveAltApplied: "Conflict-free dates applied",
    leaveUnpaidSwitched: "Leave request switched to unpaid leave",
    leaveCappedToPaid: "Dates capped to available paid annual leave balance",
    leaveSubmittedSuccess: "Leave request submitted to approval queue",
    leaveApprovedSuccess: "Leave approved and .ICS invite generated",
    leaveRejectedSuccess: "Leave request rejected",
    icsDownloadedSuccess: "Calendar invitation (.ICS) downloaded",
    offboardingDraftSuccess: "Offboarding package & liquidation updated",
    offboardingFinalizedSuccess: "Offboarding finalized and employee archived",
    directoryUpdatedSuccess: "Employee record saved to database",
    docPrinted: "Print preview opened (A4)",
    docDownloadedTxt: "Document downloaded (.TXT)",
    docDownloadedMd: "Document downloaded (.MD)",
    errorAnalyzeCandidate: "Failed to analyze candidate profile.",
    errorAnalyzeNetwork: "Network error while analyzing candidate.",
    errorUploadCv: "Failed to parse uploaded CV file.",
    errorUploadNetwork: "Network error while uploading CV file.",
    errorParseLeave: "Failed to parse leave request.",
    errorLeaveNetwork: "Network error while evaluating leave request.",
  },
};
