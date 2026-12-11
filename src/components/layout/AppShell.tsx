"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  AlertTriangle,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Info,
  LayoutDashboard,
  Loader2,
  Menu,
  MessageCircleQuestion,
  RotateCcw,
  Settings,
  UserCheck,
  UserMinus,
  Users,
  X,
  XCircle,
} from "lucide-react";
import { useHr } from "@/lib/storage/store";
import { SettingsModal } from "./SettingsModal";
import { DemoGuideDrawer } from "./DemoGuideDrawer";
import { HrAssistantDrawer } from "./HrAssistantDrawer";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const {
    state,
    dict,
    settings,
    storageMode,
    serverProviders,
    lastRateLimit,
    toasts,
    setLocale,
    resetDemo,
    pushToast,
    dismissToast,
    dismissRateLimit,
  } = useHr();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const isRateLimited = Boolean(lastRateLimit);

  useEffect(() => {
    if (!lastRateLimit?.hasCountdown) return;
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, [lastRateLimit]);

  const navItems = [
    { href: "/", label: dict.nav.commandCenter, icon: LayoutDashboard },
    { href: "/onboarding", label: dict.nav.onboarding, icon: UserCheck },
    { href: "/leave", label: dict.nav.leave, icon: CalendarClock },
    { href: "/offboarding", label: dict.nav.offboarding, icon: UserMinus },
    { href: "/directory", label: dict.nav.directory, icon: Users },
  ];

  const hasLiveLlm =
    settings.provider !== "deterministic" &&
    (Boolean(settings.apiKey.trim()) || serverProviders.length > 0);
  const cooldownRemainingSec = lastRateLimit
    ? Math.max(1, Math.ceil((lastRateLimit.expiresAtMs - nowMs) / 1000))
    : 0;

  const handleReset = async () => {
    if (resetting) return;
    setResetting(true);
    try {
      await resetDemo();
      pushToast({
        tone: "success",
        title: dict.feedback.resetSuccess,
      });
    } finally {
      setResetting(false);
    }
  };

  const handleLocaleChange = (nextLocale: "en" | "ro") => {
    if (state.locale === nextLocale) return;
    setLocale(nextLocale);
    pushToast({
      tone: "info",
      title:
        nextLocale === "ro"
          ? dict.feedback.localeSwitchedRo
          : dict.feedback.localeSwitchedEn,
    });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-[#2563EB] focus:px-3 focus:py-2 focus:text-xs focus:font-semibold focus:text-white focus:shadow-md"
      >
        {dict.header.skipToMain}
      </a>
      <header className="no-print sticky top-0 z-30 border-b border-slate-200 bg-white">
        {/* Top Utility Row */}
        <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-6">
          {/* Brand + Live Mode Pill */}
          <div className="flex items-center gap-3 shrink-0">
            <Link
              href="/"
              className="btn-nowrap flex items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#2563EB] text-xs font-bold tracking-tight text-white shrink-0">
                HA
              </span>
              <span className="flex flex-col leading-tight">
                <span className="text-sm font-semibold text-[#0F172A] whitespace-nowrap">
                  {dict.appName}
                </span>
                <span className="hidden sm:inline text-[11px] text-[#475569] whitespace-nowrap">
                  {dict.companyBadge}
                </span>
              </span>
            </Link>

            <span
              className={`hidden lg:inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap shrink-0 ${
                hasLiveLlm
                  ? "border-blue-200 bg-blue-50 text-[#2563EB]"
                  : "border-slate-200 bg-slate-50 text-[#475569]"
              }`}
            >
              {hasLiveLlm ? dict.header.aiLive : dict.header.aiFallback}
            </span>

            <span
              className={`hidden xl:inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap shrink-0 ${
                storageMode === "supabase"
                  ? "border-emerald-200 bg-[#ECFDF5] text-[#047857]"
                  : "border-slate-200 bg-slate-50 text-[#475569]"
              }`}
            >
              {storageMode === "supabase"
                ? dict.header.storageSupabase
                : dict.header.storageLocal}
            </span>
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-1.5 shrink-0">
            {/* EN | RO Segmented Switch */}
            <div
              role="group"
              aria-label="Language switch"
              className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5 shrink-0"
            >
              <button
                type="button"
                onClick={() => handleLocaleChange("en")}
                className={`rounded-md px-2 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  state.locale === "en"
                    ? "bg-white text-[#0F172A] shadow-xs"
                    : "text-[#475569] hover:text-[#0F172A]"
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => handleLocaleChange("ro")}
                className={`rounded-md px-2 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  state.locale === "ro"
                    ? "bg-white text-[#0F172A] shadow-xs"
                    : "text-[#475569] hover:text-[#0F172A]"
                }`}
              >
                RO
              </button>
            </div>

            <button
              type="button"
              onClick={() => setAssistantOpen(true)}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-[#0F172A] hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <MessageCircleQuestion className="h-3.5 w-3.5 text-[#2563EB] shrink-0" />
              <span>{dict.header.hrAssistant}</span>
            </button>

            <button
              type="button"
              onClick={() => setGuideOpen(true)}
              className="hidden md:inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-[#0F172A] hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <BookOpen className="h-3.5 w-3.5 text-[#2563EB] shrink-0" />
              <span>{dict.header.demoGuide}</span>
            </button>

            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              aria-label={dict.header.settings}
              title={dict.header.settings}
              className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white p-1.5 text-[#0F172A] hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <Settings className="h-4 w-4 shrink-0" />
            </button>

            <button
              type="button"
              disabled={resetting}
              onClick={handleReset}
              aria-label={dict.header.resetDemo}
              title={dict.header.resetDemo}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-[#0F172A] hover:bg-slate-50 disabled:opacity-60 active:scale-[0.98] whitespace-nowrap shrink-0"
            >
              {resetting ? (
                <Loader2 className="h-3.5 w-3.5 text-[#2563EB] animate-spin shrink-0" />
              ) : (
                <RotateCcw className="h-3.5 w-3.5 shrink-0" />
              )}
              <span className="hidden lg:inline">{dict.header.resetDemo}</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              aria-expanded={mobileMenuOpen}
              className="lg:hidden inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white p-1.5 text-[#0F172A] hover:bg-slate-50 shrink-0"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Desktop Navigation + Maternity Context Bar */}
        <div className="hidden lg:block border-t border-slate-100 bg-slate-50/75">
          <div className="mx-auto flex h-11 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6">
            <nav aria-label="Main navigation" className="flex items-center gap-1 shrink-0">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`btn-nowrap inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[13px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] ${
                      active
                        ? "bg-white text-[#2563EB] shadow-2xs border border-slate-200"
                        : "text-[#475569] hover:bg-white/70 hover:text-[#0F172A]"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>

            <span className="hidden xl:inline text-xs font-medium text-[#475569] whitespace-nowrap shrink-0">
              {dict.header.maternityBanner}
            </span>
          </div>
        </div>

        {/* Mobile / Tablet Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-slate-200 bg-white px-4 py-3 sm:px-6">
            <nav className="grid grid-cols-1 gap-1 sm:grid-cols-2">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`btn-nowrap flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium ${
                      active
                        ? "bg-blue-50 text-[#2563EB]"
                        : "text-[#475569] hover:bg-slate-100 hover:text-[#0F172A]"
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
            <div className="mt-3 flex flex-wrap gap-2 border-t border-slate-100 pt-3">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setAssistantOpen(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-[#0F172A]"
              >
                <MessageCircleQuestion className="h-3.5 w-3.5 text-[#2563EB]" />
                <span>{dict.header.hrAssistant}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setGuideOpen(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-[#0F172A]"
              >
                <BookOpen className="h-3.5 w-3.5 text-[#2563EB]" />
                <span>{dict.header.demoGuide}</span>
              </button>
              <button
                type="button"
                disabled={resetting}
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-[#0F172A] disabled:opacity-60"
              >
                {resetting ? (
                  <Loader2 className="h-3.5 w-3.5 text-[#2563EB] animate-spin" />
                ) : (
                  <RotateCcw className="h-3.5 w-3.5" />
                )}
                <span>{dict.header.resetDemo}</span>
              </button>
            </div>
          </div>
        )}
      </header>

      <main id="main-content" className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6">
        {children}
      </main>

      {(toasts.length > 0 || (isRateLimited && lastRateLimit)) && (
        <div
          aria-live="polite"
          className="no-print pointer-events-none fixed bottom-4 right-4 z-[60] flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-2.5"
        >
          {toasts.map((toast) => {
            const borderClass =
              toast.tone === "success"
                ? "border-emerald-200"
                : toast.tone === "warning"
                  ? "border-amber-300"
                  : toast.tone === "error"
                    ? "border-rose-200"
                    : "border-blue-200";
            return (
              <div
                key={toast.id}
                role="status"
                className={`hr-toast-enter pointer-events-auto flex items-start gap-3 rounded-xl border ${borderClass} bg-white p-3.5 shadow-lg`}
              >
                {toast.tone === "success" ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 text-[#047857] shrink-0" />
                ) : toast.tone === "warning" ? (
                  <AlertTriangle className="mt-0.5 h-4 w-4 text-[#B45309] shrink-0" />
                ) : toast.tone === "error" ? (
                  <XCircle className="mt-0.5 h-4 w-4 text-[#BE123C] shrink-0" />
                ) : (
                  <Info className="mt-0.5 h-4 w-4 text-[#2563EB] shrink-0" />
                )}
                <div className="min-w-0 flex-1 space-y-0.5">
                  <p className="text-xs font-semibold text-[#0F172A]">{toast.title}</p>
                  {toast.description && (
                    <p className="text-xs text-[#475569]">{toast.description}</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => dismissToast(toast.id)}
                  aria-label={dict.feedback.dismissToast}
                  className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 shrink-0"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            );
          })}

          {isRateLimited && lastRateLimit && (
            <div
              role="status"
              className="hr-toast-enter pointer-events-auto flex items-start gap-3 rounded-xl border border-amber-300 bg-white p-4 shadow-lg"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 text-[#B45309] shrink-0" />
              <div className="min-w-0 flex-1 space-y-1">
                <p className="text-xs font-semibold text-[#0F172A]">
                  {lastRateLimit.noticeReason === "rate_limit_daily"
                    ? dict.header.rateLimitTitleDaily
                    : lastRateLimit.noticeReason === "provider_quota"
                      ? dict.header.providerQuotaTitle
                      : lastRateLimit.noticeReason === "provider_auth"
                        ? dict.header.providerAuthTitle
                        : lastRateLimit.noticeReason === "provider_unavailable"
                          ? dict.header.providerUnavailableTitle
                          : dict.header.rateLimitTitle2m}
                </p>
                <p className="text-xs text-[#475569]">
                  {lastRateLimit.noticeReason === "provider_quota" ? (
                    dict.header.providerQuotaBody
                  ) : lastRateLimit.noticeReason === "provider_auth" ? (
                    dict.header.providerAuthBody
                  ) : lastRateLimit.noticeReason === "provider_unavailable" ? (
                    dict.header.providerUnavailableBody
                  ) : (
                    <>
                      {dict.header.rateLimitBody}{" "}
                      <span className="font-mono-tabular font-semibold text-[#B45309]">
                        {cooldownRemainingSec}s
                      </span>
                      .
                    </>
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={dismissRateLimit}
                aria-label={dict.header.rateLimitDismiss}
                className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 shrink-0"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      )}

      {settingsOpen && <SettingsModal open onClose={() => setSettingsOpen(false)} />}
      <DemoGuideDrawer open={guideOpen} onClose={() => setGuideOpen(false)} />
      <HrAssistantDrawer open={assistantOpen} onClose={() => setAssistantOpen(false)} />
    </div>
  );
}
