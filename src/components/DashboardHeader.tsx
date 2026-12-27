"use client";

import React from "react";
import { Activity, Calendar, Filter, Moon, Sun } from "lucide-react";
import type { ChannelFilter, DateRange } from "@/types/analytics";
import { ALL_CHANNELS } from "@/lib/analytics";
import { useTheme } from "@/components/ThemeProvider";

interface DashboardHeaderProps {
  dateRange: DateRange;
  onDateRangeChange: (range: DateRange) => void;
  channel: ChannelFilter;
  onChannelChange: (channel: ChannelFilter) => void;
}

const DATE_RANGES: readonly { value: DateRange; label: string }[] = [
  { value: "7d", label: "7D" },
  { value: "30d", label: "30D" },
  { value: "90d", label: "90D" },
];

const CHANNEL_FILTERS: readonly ChannelFilter[] = ["All", ...ALL_CHANNELS];

export function DashboardHeader({
  dateRange,
  onDateRangeChange,
  channel,
  onChannelChange,
}: DashboardHeaderProps) {
  const { theme, toggleTheme } = useTheme();

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-950/85">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4 py-3.5">
          {/* Brand */}
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm shadow-indigo-600/30">
              <Activity className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-bold tracking-tight text-slate-900 dark:text-slate-50 sm:text-lg">
                  MetricPulse
                </h1>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-700 ring-1 ring-inset ring-emerald-500/20 dark:text-emerald-400">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  Live
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                A/B Experimentation &amp; Attribution Intelligence
              </p>
            </div>
          </div>

          {/* Right controls: Date Range + Theme Toggle */}
          <div className="flex items-center gap-2.5">
            <div
              role="group"
              aria-label="Date range selector"
              className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-100/80 p-1 dark:border-slate-800 dark:bg-slate-900"
            >
              <Calendar
                className="ml-2 mr-1.5 h-3.5 w-3.5 text-slate-400"
                aria-hidden="true"
              />
              {DATE_RANGES.map((item) => {
                const active = dateRange === item.value;
                return (
                  <button
                    key={item.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onDateRangeChange(item.value)}
                    className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                      active
                        ? "bg-white text-indigo-600 shadow-sm dark:bg-slate-800 dark:text-indigo-400"
                        : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {theme === "dark" ? (
                <Sun className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Channel Filter Bar */}
        <div className="flex items-center gap-2 overflow-x-auto border-t border-slate-100 py-2.5 dark:border-slate-800/80">
          <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
            <Filter className="h-3.5 w-3.5" aria-hidden="true" />
            Channel:
          </span>
          <div role="group" aria-label="Channel filter" className="flex items-center gap-1.5">
            {CHANNEL_FILTERS.map((ch) => {
              const active = channel === ch;
              return (
                <button
                  key={ch}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onChannelChange(ch)}
                  className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium transition-all ${
                    active
                      ? "bg-indigo-600 text-white shadow-sm shadow-indigo-600/20"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200/80 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
                  }`}
                >
                  {ch}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </header>
  );
}
