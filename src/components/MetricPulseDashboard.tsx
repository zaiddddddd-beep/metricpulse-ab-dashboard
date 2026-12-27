"use client";

import React, { useMemo, useState } from "react";
import type {
  ChannelFilter,
  DateRange,
  Experiment,
  ExperimentStatus,
} from "@/types/analytics";
import { CAMPAIGNS, DAILY_METRICS, INITIAL_EXPERIMENTS } from "@/data/mockData";
import {
  aggregateChannelAttribution,
  aggregateTimeSeries,
  calculateFunnel,
  calculateKpiSummary,
} from "@/lib/analytics";
import { DashboardHeader } from "@/components/DashboardHeader";
import { KpiOverview } from "@/components/KpiOverview";
import { RevenueSpendChart } from "@/components/RevenueSpendChart";
import { ChannelAttributionChart } from "@/components/ChannelAttributionChart";
import { ConversionFunnel } from "@/components/ConversionFunnel";
import { ExperimentManager } from "@/components/ExperimentManager";
import { CampaignTable } from "@/components/CampaignTable";

export function MetricPulseDashboard() {
  const [dateRange, setDateRange] = useState<DateRange>("30d");
  const [channel, setChannel] = useState<ChannelFilter>("All");
  const [experiments, setExperiments] = useState<Experiment[]>(() =>
    INITIAL_EXPERIMENTS.map((exp) => ({
      ...exp,
      variantA: { ...exp.variantA },
      variantB: { ...exp.variantB },
    }))
  );

  const kpiSummary = useMemo(
    () => calculateKpiSummary(DAILY_METRICS, dateRange, channel),
    [dateRange, channel]
  );

  const timeSeries = useMemo(
    () => aggregateTimeSeries(DAILY_METRICS, dateRange, channel),
    [dateRange, channel]
  );

  const attribution = useMemo(
    () => aggregateChannelAttribution(DAILY_METRICS, dateRange, channel),
    [dateRange, channel]
  );

  const funnelSteps = useMemo(
    () => calculateFunnel(DAILY_METRICS, dateRange, channel),
    [dateRange, channel]
  );

  const handleUpdateStatus = (id: string, status: ExperimentStatus) => {
    setExperiments((prev) =>
      prev.map((exp) => (exp.id === id ? { ...exp, status } : exp))
    );
  };

  const handleUpdateTrafficSplit = (id: string, trafficSplitB: number) => {
    const clamped = Math.max(0, Math.min(100, trafficSplitB));
    setExperiments((prev) =>
      prev.map((exp) => (exp.id === id ? { ...exp, trafficSplitB: clamped } : exp))
    );
  };

  const handleRecordEvent = (
    id: string,
    variant: "A" | "B",
    visitorsDelta: number,
    conversionsDelta: number
  ) => {
    setExperiments((prev) =>
      prev.map((exp) => {
        if (exp.id !== id) return exp;
        if (variant === "A") {
          return {
            ...exp,
            variantA: {
              ...exp.variantA,
              visitors: exp.variantA.visitors + visitorsDelta,
              conversions: exp.variantA.conversions + conversionsDelta,
            },
          };
        }
        return {
          ...exp,
          variantB: {
            ...exp.variantB,
            visitors: exp.variantB.visitors + visitorsDelta,
            conversions: exp.variantB.conversions + conversionsDelta,
          },
        };
      })
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100">
      <DashboardHeader
        dateRange={dateRange}
        onDateRangeChange={setDateRange}
        channel={channel}
        onChannelChange={setChannel}
      />

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        {/* 1. Executive KPI Overview */}
        <KpiOverview summary={kpiSummary} dateRange={dateRange} />

        {/* 2. Interactive Data Visualizations */}
        <section
          aria-label="Revenue, Attribution, and Funnel Analytics"
          className="grid grid-cols-1 gap-6 lg:grid-cols-12"
        >
          <div className="lg:col-span-7">
            <RevenueSpendChart data={timeSeries} dateRange={dateRange} />
          </div>
          <div className="lg:col-span-5">
            <ChannelAttributionChart data={attribution} />
          </div>
          <div className="lg:col-span-12">
            <ConversionFunnel steps={funnelSteps} />
          </div>
        </section>

        {/* 3. Live A/B Experimentation & Feature Flag Manager */}
        <ExperimentManager
          experiments={experiments}
          onUpdateStatus={handleUpdateStatus}
          onUpdateTrafficSplit={handleUpdateTrafficSplit}
          onRecordEvent={handleRecordEvent}
        />

        {/* 4. Sortable, Searchable Campaign Table + CSV Export */}
        <CampaignTable campaigns={CAMPAIGNS} globalChannel={channel} />
      </main>

      <footer className="border-t border-slate-200/80 py-6 text-center text-xs text-slate-500 dark:border-slate-800/80 dark:text-slate-400">
        MetricPulse • Growth Engineering &amp; MarTech Analytics Suite • Client-Side Static Build
      </footer>
    </div>
  );
}
