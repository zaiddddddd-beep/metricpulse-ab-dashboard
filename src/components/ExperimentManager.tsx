"use client";

import React, { useMemo, useState } from "react";
import {
  Award,
  CheckCircle2,
  FlaskConical,
  Lock,
  MousePointerClick,
  PauseCircle,
  PlayCircle,
  ShieldCheck,
  Sparkles,
  Star,
  Zap,
} from "lucide-react";
import type { Experiment, ExperimentStatus } from "@/types/analytics";
import { calculateSignificance } from "@/lib/statistics";

interface ExperimentManagerProps {
  experiments: readonly Experiment[];
  onUpdateStatus: (id: string, status: ExperimentStatus) => void;
  onUpdateTrafficSplit: (id: string, splitB: number) => void;
  onRecordEvent: (
    id: string,
    variant: "A" | "B",
    visitorsDelta: number,
    conversionsDelta: number
  ) => void;
}

interface TelemetryLogItem {
  id: string;
  timestamp: string;
  message: string;
}

const STATUS_OPTIONS: readonly ExperimentStatus[] = [
  "Running",
  "Paused",
  "Winner Shipped",
];

function statusBadgeClasses(status: ExperimentStatus): string {
  switch (status) {
    case "Running":
      return "bg-emerald-500/10 text-emerald-700 ring-emerald-500/20 dark:text-emerald-400";
    case "Paused":
      return "bg-amber-500/10 text-amber-700 ring-amber-500/20 dark:text-amber-400";
    case "Winner Shipped":
      return "bg-indigo-500/10 text-indigo-700 ring-indigo-500/20 dark:text-indigo-400";
  }
}

function LivePreviewCard({
  experiment,
  activeVariant,
  onPrimaryAction,
}: {
  experiment: Experiment;
  activeVariant: "A" | "B";
  onPrimaryAction: () => void;
}) {
  const isB = activeVariant === "B";

  if (experiment.previewType === "checkout-trust") {
    return (
      <div className="rounded-xl border border-slate-200 bg-slate-50/90 p-4 dark:border-slate-700/80 dark:bg-slate-950/70">
        <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <span className="font-medium text-slate-900 dark:text-slate-100">
            Growth Pro Plan
          </span>
          <span className="font-semibold text-slate-900 tabular-nums dark:text-slate-100">
            $79 / month
          </span>
        </div>
        <div className="mt-3 space-y-2">
          <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
            •••• •••• •••• 4242 &nbsp;|&nbsp; 08/28 &nbsp;|&nbsp; CVC
          </div>
          <button
            type="button"
            onClick={onPrimaryAction}
            className="w-full rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-indigo-500"
          >
            Complete Checkout ($79)
          </button>
        </div>
        {isB && (
          <div
            data-testid="preview-trust-badges"
            className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-500/20 bg-emerald-500/5 px-3 py-2 text-[11px] font-medium text-emerald-700 dark:text-emerald-400"
          >
            <span className="inline-flex items-center gap-1">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              SOC2 Type II
            </span>
            <span className="inline-flex items-center gap-1">
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              256-bit SSL
            </span>
            <span>30-Day Money-Back</span>
          </div>
        )}
      </div>
    );
  }

  if (experiment.previewType === "annual-billing") {
    return (
      <div className="rounded-xl border border-slate-200 bg-slate-50/90 p-4 dark:border-slate-700/80 dark:bg-slate-950/70">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
            {isB ? "Annual Billing" : "Monthly Billing"}
          </span>
          {isB && (
            <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-400">
              SAVE 20%
            </span>
          )}
        </div>
        <div className="mt-2 flex items-baseline gap-1">
          <span className="text-2xl font-bold text-slate-900 tabular-nums dark:text-slate-50">
            {isB ? "$39" : "$49"}
          </span>
          <span className="text-xs text-slate-500 dark:text-slate-400">/ seat / mo</span>
        </div>
        <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
          {isB ? "Billed annually ($468/yr). Cancel anytime." : "Billed monthly. Switch to annual anytime."}
        </p>
        <button
          type="button"
          onClick={onPrimaryAction}
          className="mt-3 w-full rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-indigo-500"
        >
          {isB ? "Start Annual Plan" : "Start Monthly Plan"}
        </button>
      </div>
    );
  }

  if (experiment.previewType === "hero-social-proof") {
    return (
      <div className="rounded-xl border border-slate-200 bg-slate-50/90 p-4 dark:border-slate-700/80 dark:bg-slate-950/70">
        <p className="text-sm font-bold text-slate-900 dark:text-slate-50">
          Ship winning growth experiments 3x faster.
        </p>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Real-time attribution, feature flags, and automated significance testing.
        </p>
        <button
          type="button"
          onClick={onPrimaryAction}
          className="mt-3 w-full rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-indigo-500"
        >
          Start Free 14-Day Trial
        </button>
        {isB && (
          <div className="mt-3 flex items-center justify-between rounded-lg bg-white px-3 py-2 text-[11px] dark:bg-slate-900">
            <span className="inline-flex items-center gap-1 font-semibold text-amber-500">
              <Star className="h-3.5 w-3.5 fill-amber-400" aria-hidden="true" />
              4.9/5 on G2
            </span>
            <span className="text-slate-600 dark:text-slate-300">
              14,200+ growth teams
            </span>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/90 p-4 dark:border-slate-700/80 dark:bg-slate-950/70">
      <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
        {isB ? "Workspace Setup (2/3 Complete)" : "Welcome to MetricPulse"}
      </p>
      {isB ? (
        <ul className="mt-2 space-y-1.5 text-[11px] text-slate-600 dark:text-slate-300">
          <li className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            Connect ad channels
          </li>
          <li className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            Create first experiment flag
          </li>
          <li className="flex items-center gap-1.5 font-medium text-indigo-600 dark:text-indigo-400">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Fire first conversion event
          </li>
        </ul>
      ) : (
        <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
          Read our SDK documentation to begin sending conversion events.
        </p>
      )}
      <button
        type="button"
        onClick={onPrimaryAction}
        className="mt-3 w-full rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-indigo-500"
      >
        {isB ? "Complete Setup & Activate" : "Open SDK Docs"}
      </button>
    </div>
  );
}

export function ExperimentManager({
  experiments,
  onUpdateStatus,
  onUpdateTrafficSplit,
  onRecordEvent,
}: ExperimentManagerProps) {
  const [selectedId, setSelectedId] = useState<string>(experiments[0]?.id ?? "");
  const [previewVariant, setPreviewVariant] = useState<"A" | "B">("B");
  const [eventLog, setEventLog] = useState<TelemetryLogItem[]>([]);

  const selectedExperiment = useMemo(
    () => experiments.find((e) => e.id === selectedId) ?? experiments[0],
    [experiments, selectedId]
  );

  const selectedStats = useMemo(() => {
    if (!selectedExperiment) return null;
    return calculateSignificance(
      selectedExperiment.variantA.visitors,
      selectedExperiment.variantA.conversions,
      selectedExperiment.variantB.visitors,
      selectedExperiment.variantB.conversions
    );
  }, [selectedExperiment]);

  const appendLog = (message: string) => {
    const now = new Date();
    const timeStr = now.toTimeString().slice(0, 8);
    setEventLog((prev) => [
      { id: `${Date.now()}-${Math.random()}`, timestamp: timeStr, message },
      ...prev.slice(0, 3),
    ]);
  };

  const handleSimulate = (visitorsDelta: number, conversionsDelta: number, label: string) => {
    if (!selectedExperiment) return;
    onRecordEvent(selectedExperiment.id, previewVariant, visitorsDelta, conversionsDelta);
    appendLog(
      `[${selectedExperiment.key}] Variant ${previewVariant}: ${label}`
    );
  };

  if (!selectedExperiment || !selectedStats) return null;

  return (
    <section
      aria-label="Live A/B Experimentation and Feature Flag Manager"
      className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/90"
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
            <FlaskConical className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
              Live A/B Experimentation &amp; Feature Flags
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Adjust traffic splits, toggle experiment states, and test statistical significance in real time
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span className="rounded-md bg-slate-100 px-2 py-1 font-mono text-[11px] dark:bg-slate-800">
            Two-Proportion Z-Test (α = 0.05)
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Experiment List */}
        <div className="space-y-3 lg:col-span-7">
          {experiments.map((exp) => {
            const sig = calculateSignificance(
              exp.variantA.visitors,
              exp.variantA.conversions,
              exp.variantB.visitors,
              exp.variantB.conversions
            );
            const isSelected = exp.id === selectedExperiment.id;

            return (
              <div
                key={exp.id}
                data-testid={`experiment-card-${exp.id}`}
                onClick={() => setSelectedId(exp.id)}
                className={`cursor-pointer rounded-xl border p-4 transition-all ${
                  isSelected
                    ? "border-indigo-500 bg-indigo-50/40 ring-1 ring-indigo-500/20 dark:border-indigo-500/80 dark:bg-indigo-950/20"
                    : "border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-950/40 dark:hover:border-slate-700"
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                        {exp.name}
                      </h3>
                      <span
                        data-testid={`experiment-status-badge-${exp.id}`}
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset ${statusBadgeClasses(
                          exp.status
                        )}`}
                      >
                        {exp.status === "Running" && (
                          <PlayCircle className="h-3 w-3" aria-hidden="true" />
                        )}
                        {exp.status === "Paused" && (
                          <PauseCircle className="h-3 w-3" aria-hidden="true" />
                        )}
                        {exp.status === "Winner Shipped" && (
                          <Award className="h-3 w-3" aria-hidden="true" />
                        )}
                        {exp.status}
                      </span>
                    </div>
                    <p className="mt-0.5 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                      flag: {exp.key} • {exp.primaryMetric}
                    </p>
                  </div>

                  {/* Status selector */}
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="flex items-center gap-1"
                  >
                    <label htmlFor={`status-${exp.id}`} className="sr-only">
                      Status for {exp.name}
                    </label>
                    <select
                      id={`status-${exp.id}`}
                      aria-label={`Status for ${exp.name}`}
                      value={exp.status}
                      onChange={(e) =>
                        onUpdateStatus(exp.id, e.target.value as ExperimentStatus)
                      }
                      className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                    >
                      {STATUS_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Variant A vs B stats row */}
                <div className="mt-3 grid grid-cols-2 gap-2 text-xs tabular-nums sm:grid-cols-4">
                  <div className="rounded-lg bg-slate-100/80 px-2.5 py-2 dark:bg-slate-800/70">
                    <span className="block text-[10px] font-medium uppercase text-slate-500 dark:text-slate-400">
                      Control (A)
                    </span>
                    <span
                      data-testid={`exp-a-rate-${exp.id}`}
                      className="font-bold text-slate-900 dark:text-slate-100"
                    >
                      {sig.controlRate.toFixed(2)}%
                    </span>
                    <span className="block text-[10px] text-slate-500 dark:text-slate-400">
                      {exp.variantA.conversions.toLocaleString()} / {exp.variantA.visitors.toLocaleString()}
                    </span>
                  </div>

                  <div className="rounded-lg bg-slate-100/80 px-2.5 py-2 dark:bg-slate-800/70">
                    <span className="block text-[10px] font-medium uppercase text-slate-500 dark:text-slate-400">
                      Variant (B)
                    </span>
                    <span
                      data-testid={`exp-b-rate-${exp.id}`}
                      className="font-bold text-indigo-600 dark:text-indigo-400"
                    >
                      {sig.variantRate.toFixed(2)}%
                    </span>
                    <span className="block text-[10px] text-slate-500 dark:text-slate-400">
                      {exp.variantB.conversions.toLocaleString()} / {exp.variantB.visitors.toLocaleString()}
                    </span>
                  </div>

                  <div className="rounded-lg bg-slate-100/80 px-2.5 py-2 dark:bg-slate-800/70">
                    <span className="block text-[10px] font-medium uppercase text-slate-500 dark:text-slate-400">
                      Rel. Lift
                    </span>
                    <span
                      className={`font-bold ${
                        sig.relativeLift >= 0
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-rose-600 dark:text-rose-400"
                      }`}
                    >
                      {sig.relativeLift >= 0 ? "+" : ""}
                      {sig.relativeLift.toFixed(1)}%
                    </span>
                    <span className="block text-[10px] text-slate-500 dark:text-slate-400">
                      p = {sig.pValue < 0.001 ? "<0.001" : sig.pValue.toFixed(3)}
                    </span>
                  </div>

                  <div className="rounded-lg bg-slate-100/80 px-2.5 py-2 dark:bg-slate-800/70">
                    <span className="block text-[10px] font-medium uppercase text-slate-500 dark:text-slate-400">
                      Confidence
                    </span>
                    <span className="font-bold text-slate-900 dark:text-slate-100">
                      {sig.confidence.toFixed(1)}%
                    </span>
                    <span
                      className={`block text-[10px] font-semibold ${
                        sig.winner === "variant"
                          ? "text-emerald-600 dark:text-emerald-400"
                          : sig.winner === "control"
                            ? "text-rose-600 dark:text-rose-400"
                            : "text-slate-500 dark:text-slate-400"
                      }`}
                    >
                      {sig.winner === "variant"
                        ? "Winner: Variant B"
                        : sig.winner === "control"
                          ? "Winner: Control A"
                          : "Inconclusive"}
                    </span>
                  </div>
                </div>

                {/* Traffic Split Slider */}
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="mt-3 flex items-center gap-3 pt-1"
                >
                  <label
                    htmlFor={`split-${exp.id}`}
                    className="shrink-0 text-[11px] font-medium text-slate-600 dark:text-slate-400"
                  >
                    Traffic Split
                  </label>
                  <input
                    id={`split-${exp.id}`}
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={exp.trafficSplitB}
                    aria-label={`Traffic split for ${exp.name}`}
                    onChange={(e) =>
                      onUpdateTrafficSplit(exp.id, Number(e.target.value))
                    }
                    className="h-1.5 flex-1 cursor-pointer appearance-none rounded-lg bg-slate-200 accent-indigo-600 dark:bg-slate-700"
                  />
                  <span className="w-24 shrink-0 text-right font-mono text-[11px] font-semibold text-slate-700 tabular-nums dark:text-slate-300">
                    A {100 - exp.trafficSplitB}% / B {exp.trafficSplitB}%
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Right: Live Preview Sandbox + Statistical Significance Breakdown */}
        <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/60 lg:col-span-5">
          <div>
            <div className="flex items-center justify-between gap-2">
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                  Live Preview Sandbox
                </span>
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-50">
                  {selectedExperiment.name}
                </h3>
              </div>

              {/* Variant A / B Switcher */}
              <div
                role="group"
                aria-label="Preview variant switcher"
                className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 dark:border-slate-700 dark:bg-slate-900"
              >
                <button
                  type="button"
                  aria-pressed={previewVariant === "A"}
                  onClick={() => setPreviewVariant("A")}
                  className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                    previewVariant === "A"
                      ? "bg-slate-900 text-white dark:bg-indigo-600"
                      : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
                  }`}
                >
                  Variant A
                </button>
                <button
                  type="button"
                  aria-pressed={previewVariant === "B"}
                  onClick={() => setPreviewVariant("B")}
                  className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                    previewVariant === "B"
                      ? "bg-slate-900 text-white dark:bg-indigo-600"
                      : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
                  }`}
                >
                  Variant B
                </button>
              </div>
            </div>

            <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              {selectedExperiment.hypothesis}
            </p>

            {/* Live Embedded Marketing Card */}
            <div className="mt-4">
              <LivePreviewCard
                experiment={selectedExperiment}
                activeVariant={previewVariant}
                onPrimaryAction={() =>
                  handleSimulate(1, 1, "CTA clicked → Conversion recorded")
                }
              />
            </div>

            {/* Event Simulation Controls */}
            <div className="mt-4">
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Simulate Telemetry Events (Variant {previewVariant})
              </p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <button
                  type="button"
                  onClick={() => handleSimulate(1, 0, "+1 visitor (no conversion)")}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <MousePointerClick className="h-3.5 w-3.5" aria-hidden="true" />
                  +1 Visit
                </button>
                <button
                  type="button"
                  data-testid="simulate-conversion-btn"
                  onClick={() => handleSimulate(1, 1, "+1 visitor & +1 conversion")}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-2.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-500"
                >
                  <Zap className="h-3.5 w-3.5" aria-hidden="true" />
                  +1 Conversion
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleSimulate(
                      50,
                      previewVariant === "B" ? 4 : 2,
                      `Burst +50 visitors (+${previewVariant === "B" ? 4 : 2} conv)`
                    )
                  }
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-2 text-xs font-semibold text-indigo-700 transition-colors hover:bg-indigo-100 dark:border-indigo-500/30 dark:bg-indigo-500/10 dark:text-indigo-300 dark:hover:bg-indigo-500/20"
                >
                  Burst +50
                </button>
              </div>
            </div>
          </div>

          {/* Statistical Significance Calculator Output */}
          <div className="mt-5 rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                Statistical Significance Calculator
              </span>
              <span
                data-testid="significance-verdict"
                className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                  selectedStats.isSignificant
                    ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                    : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
                }`}
              >
                {selectedStats.isSignificant
                  ? selectedStats.winner === "variant"
                    ? "Variant B Wins"
                    : "Control A Wins"
                  : "Needs More Data"}
              </span>
            </div>
            <dl className="mt-2.5 grid grid-cols-3 gap-2 text-xs tabular-nums">
              <div>
                <dt className="text-[10px] text-slate-500 dark:text-slate-400">Z-Score</dt>
                <dd className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                  {selectedStats.zScore.toFixed(2)}
                </dd>
              </div>
              <div>
                <dt className="text-[10px] text-slate-500 dark:text-slate-400">P-Value</dt>
                <dd className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                  {selectedStats.pValue < 0.0001
                    ? "<0.0001"
                    : selectedStats.pValue.toFixed(4)}
                </dd>
              </div>
              <div>
                <dt className="text-[10px] text-slate-500 dark:text-slate-400">Confidence</dt>
                <dd className="font-mono font-semibold text-indigo-600 dark:text-indigo-400">
                  {selectedStats.confidence.toFixed(2)}%
                </dd>
              </div>
            </dl>

            {eventLog.length > 0 && (
              <div className="mt-3 border-t border-slate-100 pt-2.5 dark:border-slate-800">
                <p className="mb-1 text-[10px] font-semibold uppercase text-slate-400">
                  Live Telemetry Stream
                </p>
                <ul className="space-y-1 font-mono text-[10px] text-slate-600 dark:text-slate-400">
                  {eventLog.map((entry) => (
                    <li key={entry.id} className="truncate">
                      <span className="text-slate-400">{entry.timestamp}</span>{" "}
                      {entry.message}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
