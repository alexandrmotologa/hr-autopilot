"use client";

import Link from "next/link";
import { CheckSquare, X } from "lucide-react";
import { useEscapeClose } from "@/lib/hooks/useEscapeClose";
import { useHr } from "@/lib/storage/store";

interface DemoGuideDrawerProps {
  open: boolean;
  onClose: () => void;
}

export function DemoGuideDrawer({ open, onClose }: DemoGuideDrawerProps) {
  const { dict } = useHr();
  useEscapeClose(open, onClose);
  if (!open) return null;

  const steps = [
    { href: "/", title: dict.guide.step1Title, desc: dict.guide.step1Desc },
    { href: "/onboarding", title: dict.guide.step2Title, desc: dict.guide.step2Desc },
    { href: "/leave", title: dict.guide.step3Title, desc: dict.guide.step3Desc },
    { href: "/offboarding", title: dict.guide.step4Title, desc: dict.guide.step4Desc },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/35"
      role="dialog"
      aria-modal="true"
      aria-labelledby="demo-guide-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex h-full w-full max-w-md flex-col border-l border-slate-200 bg-white p-6 shadow-xl overflow-y-auto">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
          <div className="flex items-center gap-2">
            <CheckSquare className="h-5 w-5 text-[#2563EB] shrink-0" />
            <h2 id="demo-guide-title" className="text-base font-semibold text-[#0F172A]">
              {dict.guide.title}
            </h2>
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

        <p className="mt-3 text-sm text-[#475569]">{dict.guide.subtitle}</p>

        <div className="mt-5 space-y-3">
          {steps.map((step) => (
            <div
              key={step.href}
              className="rounded-xl border border-slate-200 bg-slate-50/70 p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-[#0F172A]">{step.title}</h3>
                <Link
                  href={step.href}
                  onClick={onClose}
                  className="btn-nowrap rounded-md bg-[#2563EB] px-2.5 py-1 text-xs font-medium text-white hover:bg-blue-700"
                >
                  {dict.guide.openRoute}
                </Link>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-[#475569]">{step.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
