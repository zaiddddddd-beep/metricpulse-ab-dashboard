"use client";

import React from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { ChannelAttributionPoint } from "@/types/analytics";
import { formatCompactNumber, formatCurrency } from "@/lib/analytics";
import { useTheme } from "@/components/ThemeProvider";

interface ChannelAttributionChartProps {
  data: readonly ChannelAttributionPoint[];
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{
    payload?: ChannelAttributionPoint;
  }>;
}

function AttributionTooltip({ active, payload }: CustomTooltipProps) {
  if (!active || !payload || !payload[0]?.payload) return null;
  const item = payload[0].payload;

  return (
    <div className="rounded-xl border border-slate-200 bg-white/95 p-3 shadow-lg backdrop-blur-sm dark:border-slate-700 dark:bg-slate-900/95">
      <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
        {item.channel}
      </p>
      <div className="mt-2 space-y-1 text-xs tabular-nums">
        <div className="flex items-center justify-between gap-4">
          <span className="text-slate-500 dark:text-slate-400">ROAS</span>
          <span className="font-semibold text-indigo-600 dark:text-indigo-400">
            {item.roas.toFixed(2)}x
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-slate-500 dark:text-slate-400">Conversions</span>
          <span className="font-semibold text-emerald-600 dark:text-emerald-400">
            {formatCompactNumber(item.conversions)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-slate-500 dark:text-slate-400">Revenue</span>
          <span className="font-medium text-slate-900 dark:text-slate-100">
            {formatCurrency(item.revenue, true)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-slate-500 dark:text-slate-400">CAC</span>
          <span className="font-medium text-slate-900 dark:text-slate-100">
            {formatCurrency(item.cac)}
          </span>
        </div>
      </div>
    </div>
  );
}

export function ChannelAttributionChart({ data }: ChannelAttributionChartProps) {
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const gridColor = isDark ? "#1e293b" : "#e2e8f0";
  const axisColor = isDark ? "#94a3b8" : "#64748b";

  return (
    <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/90">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
            Channel Attribution
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            ROAS multiplier &amp; paid conversions by acquisition channel
          </p>
        </div>
        <div className="flex items-center gap-3 text-xs">
          <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
            <span className="h-2.5 w-2.5 rounded-sm bg-indigo-500" />
            ROAS (x)
          </span>
          <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
            <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" />
            Conversions
          </span>
        </div>
      </div>

      <div className="h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={[...data]} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
            <XAxis
              dataKey="channel"
              tick={{ fill: axisColor, fontSize: 11 }}
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              yAxisId="roas"
              orientation="left"
              tick={{ fill: axisColor, fontSize: 11 }}
              tickLine={false}
              axisLine={false}
              tickFormatter={(v: number) => `${v}x`}
              width={40}
            />
            <YAxis
              yAxisId="conversions"
              orientation="right"
              tick={{ fill: axisColor, fontSize: 11 }}
              tickLine={false}
              axisLine={false}
              tickFormatter={(v: number) => formatCompactNumber(v)}
              width={48}
            />
            <Tooltip content={<AttributionTooltip />} />
            <Bar
              yAxisId="roas"
              dataKey="roas"
              name="ROAS"
              fill="#6366f1"
              radius={[6, 6, 0, 0]}
              maxBarSize={28}
            />
            <Bar
              yAxisId="conversions"
              dataKey="conversions"
              name="Conversions"
              fill="#10b981"
              radius={[6, 6, 0, 0]}
              maxBarSize={28}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
