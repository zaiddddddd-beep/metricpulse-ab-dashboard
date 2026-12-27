"use client";

import React from "react";
import {
  ArrowDownRight,
  ArrowUpRight,
  DollarSign,
  Percent,
  Target,
  TrendingUp,
  Wallet,
} from "lucide-react";
import type { DateRange, KpiSummary } from "@/types/analytics";
import { formatCurrency, formatPercent, formatRoas } from "@/lib/analytics";

interface KpiOverviewProps {
  summary: KpiSummary;
  dateRange: DateRange;
}

interface KpiCardConfig {
  id: string;
  label: string;
  formattedValue: string;
  previousLabel: string;
  deltaPercent: number;
  invertPolarity?: boolean;
  icon: React.ComponentType<{ className?: string }>;
}

export function KpiOverview({ summary, dateRange }: KpiOverviewProps) {
  const cards: KpiCardConfig[] = [
    {
      id: "revenue",
      label: "Attributed Revenue",
      formattedValue: formatCurrency(summary.revenue.current, true),
      previousLabel: `Prior ${dateRange}: ${formatCurrency(summary.revenue.previous, true)}`,
      deltaPercent: summary.revenue.deltaPercent,
      icon: DollarSign,
    },
    {
      id: "spend",
      label: "Total Spend",
      formattedValue: formatCurrency(summary.totalSpend.current, true),
      previousLabel: `Prior ${dateRange}: ${formatCurrency(summary.totalSpend.previous, true)}`,
      deltaPercent: summary.totalSpend.deltaPercent,
      icon: Wallet,
    },
    {
      id: "roas",
      label: "Blended ROAS",
      formattedValue: formatRoas(summary.blendedRoas.current),
      previousLabel: `Prior ${dateRange}: ${formatRoas(summary.blendedRoas.previous)}`,
      deltaPercent: summary.blendedRoas.deltaPercent,
      icon: TrendingUp,
    },
    {
      id: "cac",
      label: "Blended CAC",
      formattedValue: formatCurrency(summary.cac.current),
      previousLabel: `Prior ${dateRange}: ${formatCurrency(summary.cac.previous)}`,
      deltaPercent: summary.cac.deltaPercent,
      invertPolarity: true,
      icon: Target,
    },
    {
      id: "cvr",
      label: "Click-to-Paid CVR",
      formattedValue: formatPercent(summary.conversionRate.current),
      previousLabel: `Prior ${dateRange}: ${formatPercent(summary.conversionRate.previous)}`,
      deltaPercent: summary.conversionRate.deltaPercent,
      icon: Percent,
    },
  ];

  return (
    <section aria-label="Executive KPI Overview">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {cards.map((card) => {
          const Icon = card.icon;
          const isPositiveMove = card.invertPolarity
            ? card.deltaPercent <= 0
            : card.deltaPercent >= 0;
          const isUp = card.deltaPercent >= 0;

          return (
            <article
              key={card.id}
              data-testid={`kpi-card-${card.id}`}
              className="group relative rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm transition-all hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-900/90 dark:hover:border-indigo-500/40"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {card.label}
                </span>
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </div>

              <div className="mt-2.5 flex items-baseline justify-between gap-2">
                <p
                  data-testid={`kpi-value-${card.id}`}
                  className="text-2xl font-bold tracking-tight text-slate-900 tabular-nums dark:text-slate-50"
                >
                  {card.formattedValue}
                </p>
              </div>

              <div className="mt-3 flex items-center justify-between gap-2">
                <span
                  className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums ${
                    isPositiveMove
                      ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                      : "bg-rose-500/10 text-rose-700 dark:text-rose-400"
                  }`}
                >
                  {isUp ? (
                    <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                  ) : (
                    <ArrowDownRight className="h-3 w-3" aria-hidden="true" />
                  )}
                  {isUp ? "+" : ""}
                  {card.deltaPercent.toFixed(1)}%
                </span>
                <span className="truncate text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                  {card.previousLabel}
                </span>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
