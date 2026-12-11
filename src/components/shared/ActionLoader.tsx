"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";

interface ActionLoaderProps {
  title: string;
  steps: string[];
  subtitle?: string;
}

/**
 * Informative step-by-step progress card shown while AI parsing, file extraction,
 * or database calculations are running.
 */
export function ActionLoader({ title, steps, subtitle }: ActionLoaderProps) {
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (steps.length <= 1) return;
    const id = setInterval(() => {
      setActiveIndex((prev) => (prev < steps.length - 1 ? prev + 1 : prev));
    }, 950);
    return () => clearInterval(id);
  }, [steps.length]);

  return (
    <div
      role="status"
      aria-live="polite"
      className="rounded-xl border border-blue-200 bg-blue-50/75 p-4 space-y-3"
    >
      <div className="flex items-start gap-2.5">
        <Loader2 className="mt-0.5 h-4 w-4 text-[#2563EB] animate-spin shrink-0" />
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold text-[#0F172A]">{title}</p>
          {subtitle && (
            <p className="font-mono-tabular mt-0.5 text-[11px] text-[#2563EB] truncate">
              {subtitle}
            </p>
          )}
        </div>
      </div>

      <div className="h-1.5 w-full overflow-hidden rounded-full bg-blue-100">
        <div className="hr-progress-indeterminate h-full w-2/3 rounded-full bg-[#2563EB]" />
      </div>

      {steps.length > 0 && (
        <ul className="space-y-1.5">
          {steps.map((step, idx) => {
            const isDone = idx < activeIndex;
            const isCurrent = idx === activeIndex;
            return (
              <li key={step} className="flex items-center gap-2 text-xs">
                {isDone ? (
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#047857] shrink-0" />
                ) : isCurrent ? (
                  <span className="inline-flex h-3.5 w-3.5 items-center justify-center shrink-0">
                    <span className="h-2 w-2 rounded-full bg-[#2563EB] animate-pulse" />
                  </span>
                ) : (
                  <span className="inline-flex h-3.5 w-3.5 items-center justify-center shrink-0">
                    <span className="h-1.5 w-1.5 rounded-full bg-slate-300" />
                  </span>
                )}
                <span
                  className={
                    isDone
                      ? "text-[#047857] font-medium"
                      : isCurrent
                        ? "text-[#0F172A] font-medium"
                        : "text-[#475569]"
                  }
                >
                  {step}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
