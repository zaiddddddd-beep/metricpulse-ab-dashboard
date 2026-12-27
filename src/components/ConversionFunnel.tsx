"use client";

import React from "react";
import { ArrowDown } from "lucide-react";
import type { FunnelStep } from "@/types/analytics";
import { formatCompactNumber } from "@/lib/analytics";

interface ConversionFunnelProps {
  steps: readonly FunnelStep[];
}

const STEP_BAR_COLORS = [
  "bg-indigo-500",
  "bg-indigo-400",
  "bg-violet-500",
  "bg-sky-500",
  "bg-emerald-500",
];

export function ConversionFunnel({ steps }: ConversionFunnelProps) {
  const firstStep = steps[0];
  const lastStep = steps[steps.length - 1];
  const overallConversion =
    firstStep && lastStep && firstStep.count > 0
      ? (lastStep.count / firstStep.count) * 100
      : 0;

  // Use log-scaled visual widths so small bottom-of-funnel steps remain readable
  const maxLog = firstStep && firstStep.count > 0 ? Math.log10(firstStep.count + 1) : 1;

  return (
    <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/90">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
            Conversion Funnel Breakdown
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            End-to-end progression with step-to-step drop-off rates
          </p>
        </div>
        <div className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 tabular-nums dark:bg-slate-800 dark:text-slate-300">
          Imp → Paid:{" "}
          <span className="font-bold text-emerald-600 dark:text-emerald-400">
            {overallConversion.toFixed(3)}%
          </span>
        </div>
      </div>

      <div className="space-y-3">
        {steps.map((step, index) => {
          const visualWidth =
            step.count > 0
              ? Math.max(14, Math.round((Math.log10(step.count + 1) / maxLog) * 100))
              : 4;

          return (
            <div key={step.id} data-testid={`funnel-step-${step.id}`}>
              {index > 0 && (
                <div className="mb-2 flex items-center gap-2 pl-2 text-[11px] tabular-nums">
                  <ArrowDown className="h-3 w-3 text-slate-400" aria-hidden="true" />
                  <span className="font-medium text-emerald-600 dark:text-emerald-400">
                    {step.stepConversionRate.toFixed(1)}% converted
                  </span>
                  <span className="text-slate-300 dark:text-slate-700">•</span>
                  <span className="font-medium text-rose-600 dark:text-rose-400">
                    -{step.dropOffRate.toFixed(1)}% drop-off
                  </span>
                </div>
              )}

              <div className="flex items-center justify-between gap-3 text-xs">
                <span className="w-24 shrink-0 font-semibold text-slate-800 dark:text-slate-200">
                  {step.label}
                </span>
                <div className="relative h-7 flex-1 overflow-hidden rounded-lg bg-slate-100 dark:bg-slate-800/80">
                  <div
                    className={`flex h-full items-center rounded-lg px-2.5 text-[11px] font-semibold text-white transition-all duration-300 ${
                      STEP_BAR_COLORS[index] ?? "bg-indigo-500"
                    }`}
                    style={{ width: `${visualWidth}%` }}
                  >
                    <span className="truncate tabular-nums">
                      {formatCompactNumber(step.count)}
                    </span>
                  </div>
                </div>
                <span className="w-16 shrink-0 text-right text-xs font-medium text-slate-500 tabular-nums dark:text-slate-400">
                  {step.percentOfTop >= 1
                    ? `${step.percentOfTop.toFixed(1)}%`
                    : `${step.percentOfTop.toFixed(2)}%`}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
