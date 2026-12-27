import type {
  Campaign,
  CampaignFilterOptions,
  Channel,
  ChannelAttributionPoint,
  ChannelFilter,
  DailyMetric,
  DateRange,
  FunnelStep,
  KpiMetricValue,
  KpiSummary,
  TimeSeriesPoint,
} from "@/types/analytics";

export const ALL_CHANNELS: readonly Channel[] = [
  "Meta Ads",
  "Google Ads",
  "LinkedIn",
  "Email",
  "Organic",
] as const;

export function dateRangeToDays(range: DateRange): number {
  switch (range) {
    case "7d":
      return 7;
    case "30d":
      return 30;
    case "90d":
      return 90;
  }
}

/**
 * Extracts unique sorted dates from daily metrics and splits them into
 * the active period (last N days) and the immediately preceding N-day period.
 */
export function splitMetricsByPeriod(
  metrics: readonly DailyMetric[],
  dateRange: DateRange,
  channel: ChannelFilter
): { current: DailyMetric[]; previous: DailyMetric[] } {
  const days = dateRangeToDays(dateRange);
  const channelFiltered =
    channel === "All"
      ? metrics
      : metrics.filter((item) => item.channel === channel);

  const uniqueDates = Array.from(
    new Set(channelFiltered.map((m) => m.date))
  ).sort();

  const currentDates = new Set(uniqueDates.slice(-days));
  const previousDates = new Set(
    uniqueDates.slice(Math.max(0, uniqueDates.length - days * 2), Math.max(0, uniqueDates.length - days))
  );

  const current: DailyMetric[] = [];
  const previous: DailyMetric[] = [];

  for (const item of channelFiltered) {
    if (currentDates.has(item.date)) {
      current.push(item);
    } else if (previousDates.has(item.date)) {
      previous.push(item);
    }
  }

  return { current, previous };
}

function computeDeltaPercent(current: number, previous: number): number {
  if (previous === 0) {
    return current === 0 ? 0 : 100;
  }
  return ((current - previous) / Math.abs(previous)) * 100;
}

function buildKpiValue(current: number, previous: number): KpiMetricValue {
  return {
    current,
    previous,
    deltaPercent: computeDeltaPercent(current, previous),
  };
}

interface PeriodTotals {
  spend: number;
  revenue: number;
  clicks: number;
  paid: number;
}

function sumPeriodTotals(items: readonly DailyMetric[]): PeriodTotals {
  return items.reduce<PeriodTotals>(
    (acc, item) => ({
      spend: acc.spend + item.spend,
      revenue: acc.revenue + item.revenue,
      clicks: acc.clicks + item.clicks,
      paid: acc.paid + item.paid,
    }),
    { spend: 0, revenue: 0, clicks: 0, paid: 0 }
  );
}

export function calculateKpiSummary(
  metrics: readonly DailyMetric[],
  dateRange: DateRange,
  channel: ChannelFilter
): KpiSummary {
  const { current, previous } = splitMetricsByPeriod(metrics, dateRange, channel);
  const curr = sumPeriodTotals(current);
  const prev = sumPeriodTotals(previous);

  const currRoas = curr.spend > 0 ? curr.revenue / curr.spend : 0;
  const prevRoas = prev.spend > 0 ? prev.revenue / prev.spend : 0;

  const currCac = curr.paid > 0 ? curr.spend / curr.paid : 0;
  const prevCac = prev.paid > 0 ? prev.spend / prev.paid : 0;

  const currCvr = curr.clicks > 0 ? (curr.paid / curr.clicks) * 100 : 0;
  const prevCvr = prev.clicks > 0 ? (prev.paid / prev.clicks) * 100 : 0;

  return {
    totalSpend: buildKpiValue(curr.spend, prev.spend),
    revenue: buildKpiValue(curr.revenue, prev.revenue),
    blendedRoas: buildKpiValue(currRoas, prevRoas),
    cac: buildKpiValue(currCac, prevCac),
    conversionRate: buildKpiValue(currCvr, prevCvr),
  };
}

export function aggregateTimeSeries(
  metrics: readonly DailyMetric[],
  dateRange: DateRange,
  channel: ChannelFilter
): TimeSeriesPoint[] {
  const { current } = splitMetricsByPeriod(metrics, dateRange, channel);
  const byDate = new Map<string, { revenue: number; spend: number; conversions: number }>();

  for (const row of current) {
    const existing = byDate.get(row.date) ?? { revenue: 0, spend: 0, conversions: 0 };
    existing.revenue += row.revenue;
    existing.spend += row.spend;
    existing.conversions += row.paid;
    byDate.set(row.date, existing);
  }

  return Array.from(byDate.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, totals]) => {
      const [, month, day] = date.split("-");
      const monthNames = [
        "Jan", "Feb", "Mar", "Apr", "May", "Jun",
        "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
      ];
      const monthIdx = Math.max(0, Math.min(11, Number(month) - 1));
      return {
        date,
        label: `${monthNames[monthIdx]} ${Number(day)}`,
        revenue: Math.round(totals.revenue),
        spend: Math.round(totals.spend),
        conversions: totals.conversions,
        roas: totals.spend > 0 ? Number((totals.revenue / totals.spend).toFixed(2)) : 0,
      };
    });
}

export function aggregateChannelAttribution(
  metrics: readonly DailyMetric[],
  dateRange: DateRange,
  channelFilter: ChannelFilter
): ChannelAttributionPoint[] {
  const { current } = splitMetricsByPeriod(metrics, dateRange, channelFilter);
  const channelsToInclude =
    channelFilter === "All" ? ALL_CHANNELS : ([channelFilter] as const);

  const map = new Map<Channel, { spend: number; revenue: number; conversions: number }>();
  for (const ch of channelsToInclude) {
    map.set(ch, { spend: 0, revenue: 0, conversions: 0 });
  }

  for (const row of current) {
    const entry = map.get(row.channel);
    if (entry) {
      entry.spend += row.spend;
      entry.revenue += row.revenue;
      entry.conversions += row.paid;
    }
  }

  return channelsToInclude.map((ch) => {
    const totals = map.get(ch) ?? { spend: 0, revenue: 0, conversions: 0 };
    const roas = totals.spend > 0 ? totals.revenue / totals.spend : 0;
    const cac = totals.conversions > 0 ? totals.spend / totals.conversions : 0;
    return {
      channel: ch,
      spend: Math.round(totals.spend),
      revenue: Math.round(totals.revenue),
      conversions: totals.conversions,
      roas: Number(roas.toFixed(2)),
      cac: Number(cac.toFixed(2)),
    };
  });
}

export function calculateFunnel(
  metrics: readonly DailyMetric[],
  dateRange: DateRange,
  channel: ChannelFilter
): FunnelStep[] {
  const { current } = splitMetricsByPeriod(metrics, dateRange, channel);
  const totals = current.reduce(
    (acc, row) => ({
      impressions: acc.impressions + row.impressions,
      clicks: acc.clicks + row.clicks,
      signups: acc.signups + row.signups,
      activated: acc.activated + row.activated,
      paid: acc.paid + row.paid,
    }),
    { impressions: 0, clicks: 0, signups: 0, activated: 0, paid: 0 }
  );

  const rawSteps: Array<{ id: FunnelStep["id"]; label: string; count: number }> = [
    { id: "impressions", label: "Impressions", count: totals.impressions },
    { id: "clicks", label: "Clicks", count: totals.clicks },
    { id: "signups", label: "Signups", count: totals.signups },
    { id: "activated", label: "Activated", count: totals.activated },
    { id: "paid", label: "Paid", count: totals.paid },
  ];

  const topCount = rawSteps[0].count;

  return rawSteps.map((step, index) => {
    const prevCount = index === 0 ? step.count : rawSteps[index - 1].count;
    const stepConversionRate =
      index === 0 ? 100 : prevCount > 0 ? (step.count / prevCount) * 100 : 0;
    const dropOffRate = index === 0 ? 0 : Math.max(0, 100 - stepConversionRate);
    const percentOfTop = topCount > 0 ? (step.count / topCount) * 100 : 0;

    return {
      id: step.id,
      label: step.label,
      count: step.count,
      percentOfTop,
      stepConversionRate,
      dropOffRate,
    };
  });
}

export function filterAndSortCampaigns(
  campaigns: readonly Campaign[],
  options: CampaignFilterOptions
): Campaign[] {
  const query = options.search.trim().toLowerCase();

  const filtered = campaigns.filter((c) => {
    if (options.channel !== "All" && c.channel !== options.channel) {
      return false;
    }
    if (options.status !== "All" && c.status !== options.status) {
      return false;
    }
    if (query.length > 0 && !c.name.toLowerCase().includes(query) && !c.channel.toLowerCase().includes(query)) {
      return false;
    }
    return true;
  });

  const multiplier = options.sortDir === "asc" ? 1 : -1;
  return [...filtered].sort((a, b) => {
    const diff = a[options.sortBy] - b[options.sortBy];
    if (diff !== 0) return diff * multiplier;
    return a.name.localeCompare(b.name);
  });
}

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function campaignsToCsv(campaigns: readonly Campaign[]): string {
  const headers = [
    "Campaign ID",
    "Campaign Name",
    "Channel",
    "Status",
    "Spend ($)",
    "Revenue ($)",
    "ROAS (x)",
    "CAC ($)",
    "CTR (%)",
    "Impressions",
    "Clicks",
    "Conversions",
    "Updated At",
  ];

  const rows = campaigns.map((c) =>
    [
      c.id,
      c.name,
      c.channel,
      c.status,
      c.spend.toFixed(2),
      c.revenue.toFixed(2),
      c.roas.toFixed(2),
      c.cac.toFixed(2),
      c.ctr.toFixed(2),
      c.impressions,
      c.clicks,
      c.conversions,
      c.updatedAt,
    ]
      .map(escapeCsvCell)
      .join(",")
  );

  return [headers.map(escapeCsvCell).join(","), ...rows].join("\n");
}

export function formatCurrency(value: number, compact = false): string {
  if (compact && Math.abs(value) >= 1_000_000) {
    return `$${(value / 1_000_000).toFixed(2)}M`;
  }
  if (compact && Math.abs(value) >= 10_000) {
    return `$${(value / 1_000).toFixed(1)}k`;
  }
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: Math.abs(value) >= 100 ? 0 : 2,
  }).format(value);
}

export function formatCompactNumber(value: number): string {
  if (value >= 1_000_000) {
    return `${(value / 1_000_000).toFixed(2)}M`;
  }
  if (value >= 1_000) {
    return `${(value / 1_000).toFixed(1)}k`;
  }
  return new Intl.NumberFormat("en-US").format(Math.round(value));
}

export function formatPercent(value: number, decimals = 2): string {
  return `${value.toFixed(decimals)}%`;
}

export function formatRoas(value: number): string {
  return `${value.toFixed(2)}x`;
}
