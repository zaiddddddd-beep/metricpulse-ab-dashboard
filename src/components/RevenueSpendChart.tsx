"use client";

import React from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { DateRange, TimeSeriesPoint } from "@/types/analytics";
import { formatCurrency } from "@/lib/analytics";
import { useTheme } from "@/components/ThemeProvider";

interface RevenueSpendChartProps {
  data: readonly TimeSeriesPoint[];
  dateRange: DateRange;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{
    name?: string;
    value?: number;
    color?: string;
    dataKey?: string;
  }>;
  label?: string;
}

function ChartTooltip({ active, payload, label }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;

  const revenueEntry = payload.find((p) => p.dataKey === "revenue");
  const spendEntry = payload.find((p) => p.dataKey === "spend");
  const revenue = revenueEntry?.value ?? 0;
  const spend = spendEntry?.value ?? 0;
  const roas = spend > 0 ? revenue / spend : 0;

  return (
    <div className="rounded-xl border border-slate-200 bg-white/95 p-3 shadow-lg backdrop-blur-sm dark:border-slate-700 dark:bg-slate-900/95">
      <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">{label}</p>
      <div className="mt-2 space-y-1 text-xs tabular-nums">
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
            <span className="h-2 w-2 rounded-full bg-indigo-500" />
            Revenue
          </span>
          <span className="font-semibold text-slate-900 dark:text-slate-50">
            {formatCurrency(revenue)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            Ad Spend
          </span>
          <span className="font-semibold text-slate-900 dark:text-slate-50">
            {formatCurrency(spend)}
          </span>
        </div>
        <div className="mt-1.5 flex items-center justify-between gap-4 border-t border-slate-100 pt-1.5 dark:border-slate-800">
          <span className="text-slate-500 dark:text-slate-400">Daily ROAS</span>
          <span className="font-semibold text-indigo-600 dark:text-indigo-400">
            {roas.toFixed(2)}x
          </span>
        </div>
      </div>
    </div>
  );
}

export function RevenueSpendChart({ data, dateRange }: RevenueSpendChartProps) {
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const gridColor = isDark ? "#1e293b" : "#e2e8f0";
  const axisColor = isDark ? "#94a3b8" : "#64748b";

  return (
    <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/90">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
            Revenue vs. Ad Spend
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Daily attributed revenue efficiency over the last {dateRange}
          </p>
        </div>
        <div className="flex items-center gap-4 text-xs">
          <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
            <span className="h-2.5 w-2.5 rounded-full bg-indigo-500" />
            Revenue
          </span>
          <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
            Ad Spend
          </span>
        </div>
      </div>

      <div className="h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={[...data]} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="revenueFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#6366f1" stopOpacity={0.28} />
                <stop offset="95%" stopColor="#6366f1" stopOpacity={0.0} />
              </linearGradient>
              <linearGradient id="spendFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#10b981" stopOpacity={0.22} />
                <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
            <XAxis
              dataKey="label"
              tick={{ fill: axisColor, fontSize: 11 }}
              tickLine={false}
              axisLine={false}
              minTickGap={24}
            />
            <YAxis
              tick={{ fill: axisColor, fontSize: 11 }}
              tickLine={false}
              axisLine={false}
              tickFormatter={(val: number) => formatCurrency(val, true)}
              width={60}
            />
            <Tooltip content={<ChartTooltip />} />
            <Area
              type="monotone"
              dataKey="revenue"
              name="Revenue"
              stroke="#6366f1"
              strokeWidth={2.2}
              fill="url(#revenueFill)"
              activeDot={{ r: 4, strokeWidth: 0, fill: "#6366f1" }}
            />
            <Area
              type="monotone"
              dataKey="spend"
              name="Ad Spend"
              stroke="#10b981"
              strokeWidth={2}
              fill="url(#spendFill)"
              activeDot={{ r: 4, strokeWidth: 0, fill: "#10b981" }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
