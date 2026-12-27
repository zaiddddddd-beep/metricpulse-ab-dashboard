"use client";

import React, { useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Download,
  Search,
} from "lucide-react";
import type {
  Campaign,
  CampaignSortField,
  CampaignStatus,
  ChannelFilter,
  SortDirection,
} from "@/types/analytics";
import {
  ALL_CHANNELS,
  campaignsToCsv,
  filterAndSortCampaigns,
  formatCurrency,
  formatPercent,
  formatRoas,
} from "@/lib/analytics";

interface CampaignTableProps {
  campaigns: readonly Campaign[];
  globalChannel: ChannelFilter;
}

const PAGE_SIZE = 8;

const SORTABLE_COLUMNS: readonly { field: CampaignSortField; label: string }[] = [
  { field: "spend", label: "Spend" },
  { field: "roas", label: "ROAS" },
  { field: "cac", label: "CAC" },
  { field: "ctr", label: "CTR" },
  { field: "conversions", label: "Conversions" },
];

export function CampaignTable({ campaigns, globalChannel }: CampaignTableProps) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"All" | CampaignStatus>("All");
  const [localChannel, setLocalChannel] = useState<ChannelFilter>("All");
  const [sortBy, setSortBy] = useState<CampaignSortField>("spend");
  const [sortDir, setSortDir] = useState<SortDirection>("desc");
  const [page, setPage] = useState(1);

  const effectiveChannel = globalChannel !== "All" ? globalChannel : localChannel;

  const filtered = useMemo(
    () =>
      filterAndSortCampaigns(campaigns, {
        search,
        status: statusFilter,
        channel: effectiveChannel,
        sortBy,
        sortDir,
      }),
    [campaigns, search, statusFilter, effectiveChannel, sortBy, sortDir]
  );

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const handleSort = (field: CampaignSortField) => {
    if (sortBy === field) {
      setSortDir((prev) => (prev === "desc" ? "asc" : "desc"));
    } else {
      setSortBy(field);
      setSortDir("desc");
    }
    setPage(1);
  };

  const handleExportCsv = () => {
    const csv = campaignsToCsv(filtered);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `metricpulse-campaigns-${effectiveChannel.toLowerCase().replace(/\s+/g, "-")}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <section
      aria-label="Campaign Performance Table"
      className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/90"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
            Campaign Performance
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Showing {filtered.length} of {campaigns.length} campaigns
            {globalChannel !== "All" ? ` (filtered by ${globalChannel})` : ""}
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-indigo-500"
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          Export CSV
        </button>
      </div>

      {/* Filters toolbar */}
      <div className="mb-4 flex flex-wrap items-center gap-2.5">
        <div className="relative min-w-[220px] flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search campaigns by name or channel..."
            aria-label="Search campaigns"
            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:bg-slate-900"
          />
        </div>

        <select
          aria-label="Filter by campaign status"
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value as "All" | CampaignStatus);
            setPage(1);
          }}
          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
        >
          <option value="All">All Statuses</option>
          <option value="Active">Active</option>
          <option value="Paused">Paused</option>
          <option value="Completed">Completed</option>
        </select>

        <select
          aria-label="Filter by campaign channel"
          disabled={globalChannel !== "All"}
          value={effectiveChannel}
          onChange={(e) => {
            setLocalChannel(e.target.value as ChannelFilter);
            setPage(1);
          }}
          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
        >
          <option value="All">All Channels</option>
          {ALL_CHANNELS.map((ch) => (
            <option key={ch} value={ch}>
              {ch}
            </option>
          ))}
        </select>
      </div>

      {/* Responsive Table */}
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:text-slate-400">
              <th className="py-2.5 pr-4">Campaign</th>
              <th className="px-3 py-2.5">Channel</th>
              <th className="px-3 py-2.5">Status</th>
              {SORTABLE_COLUMNS.map((col) => {
                const isActive = sortBy === col.field;
                return (
                  <th key={col.field} className="px-3 py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() => handleSort(col.field)}
                      className="inline-flex items-center gap-1 font-semibold uppercase tracking-wider hover:text-indigo-600 dark:hover:text-indigo-400"
                    >
                      {col.label}
                      {isActive ? (
                        sortDir === "desc" ? (
                          <ArrowDown className="h-3 w-3 text-indigo-500" aria-hidden="true" />
                        ) : (
                          <ArrowUp className="h-3 w-3 text-indigo-500" aria-hidden="true" />
                        )
                      ) : (
                        <ArrowUpDown className="h-3 w-3 opacity-40" aria-hidden="true" />
                      )}
                    </button>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 tabular-nums dark:divide-slate-800/80">
            {paginated.length === 0 ? (
              <tr>
                <td
                  colSpan={8}
                  className="py-8 text-center text-xs text-slate-500 dark:text-slate-400"
                >
                  No campaigns match your current filters.
                </td>
              </tr>
            ) : (
              paginated.map((c) => (
                <tr
                  key={c.id}
                  className="transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                >
                  <td className="py-3 pr-4">
                    <p className="font-semibold text-slate-900 dark:text-slate-100">
                      {c.name}
                    </p>
                    <p className="font-mono text-[10px] text-slate-400">{c.id}</p>
                  </td>
                  <td className="px-3 py-3 text-slate-600 dark:text-slate-300">
                    {c.channel}
                  </td>
                  <td className="px-3 py-3">
                    <span
                      className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium ${
                        c.status === "Active"
                          ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                          : c.status === "Paused"
                            ? "bg-amber-500/10 text-amber-700 dark:text-amber-400"
                            : "bg-slate-200/80 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                      }`}
                    >
                      {c.status}
                    </span>
                  </td>
                  <td className="px-3 py-3 text-right font-medium text-slate-900 dark:text-slate-100">
                    {formatCurrency(c.spend)}
                  </td>
                  <td className="px-3 py-3 text-right font-semibold text-indigo-600 dark:text-indigo-400">
                    {formatRoas(c.roas)}
                  </td>
                  <td className="px-3 py-3 text-right text-slate-700 dark:text-slate-300">
                    {formatCurrency(c.cac)}
                  </td>
                  <td className="px-3 py-3 text-right text-slate-700 dark:text-slate-300">
                    {formatPercent(c.ctr)}
                  </td>
                  <td className="px-3 py-3 text-right font-semibold text-slate-900 dark:text-slate-100">
                    {c.conversions.toLocaleString()}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs dark:border-slate-800">
        <span className="text-slate-500 tabular-nums dark:text-slate-400">
          Page {safePage} of {totalPages}
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            aria-label="Previous page"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 font-medium text-slate-700 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Prev
          </button>
          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            aria-label="Next page"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 font-medium text-slate-700 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            Next
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  );
}
