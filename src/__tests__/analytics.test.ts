import { describe, expect, it } from "vitest";
import {
  aggregateChannelAttribution,
  calculateFunnel,
  calculateKpiSummary,
  campaignsToCsv,
  filterAndSortCampaigns,
} from "@/lib/analytics";
import { CAMPAIGNS, DAILY_METRICS } from "@/data/mockData";
import type { Campaign, DailyMetric } from "@/types/analytics";

describe("KPI aggregation and period-over-period deltas", () => {
  const sampleMetrics: DailyMetric[] = [
    // Prior 7d (days 1-7)
    ...Array.from({ length: 7 }, (_, i) => ({
      date: `2025-05-0${i + 1}`,
      channel: "Meta Ads" as const,
      spend: 1000,
      revenue: 3000,
      impressions: 50000,
      clicks: 1000,
      signups: 200,
      activated: 100,
      paid: 20,
    })),
    // Current 7d (days 8-14): spend +20%, revenue +50%, paid +25%
    ...Array.from({ length: 7 }, (_, i) => ({
      date: `2025-05-${String(i + 8).padStart(2, "0")}`,
      channel: "Meta Ads" as const,
      spend: 1200,
      revenue: 4500,
      impressions: 60000,
      clicks: 1200,
      signups: 250,
      activated: 125,
      paid: 25,
    })),
  ];

  it("computes spend, revenue, ROAS, CAC, CVR and period deltas accurately", () => {
    const summary = calculateKpiSummary(sampleMetrics, "7d", "Meta Ads");

    expect(summary.totalSpend.current).toBe(8400);
    expect(summary.totalSpend.previous).toBe(7000);
    expect(summary.totalSpend.deltaPercent).toBeCloseTo(20, 1);

    expect(summary.revenue.current).toBe(31500);
    expect(summary.revenue.deltaPercent).toBeCloseTo(50, 1);

    // Current ROAS = 4500/1200 = 3.75; Prev ROAS = 3.0 -> +25%
    expect(summary.blendedRoas.current).toBeCloseTo(3.75, 2);
    expect(summary.blendedRoas.deltaPercent).toBeCloseTo(25, 1);

    // Current CAC = 1200/25 = 48; Prev CAC = 1000/20 = 50 -> -4%
    expect(summary.cac.current).toBeCloseTo(48, 2);
    expect(summary.cac.deltaPercent).toBeCloseTo(-4, 1);

    // Current CVR = 25/1200 = 2.0833%; Prev CVR = 20/1000 = 2.0%
    expect(summary.conversionRate.current).toBeCloseTo(2.0833, 2);
  });

  it("recalculates totals dynamically across date ranges and channels", () => {
    const all30 = calculateKpiSummary(DAILY_METRICS, "30d", "All");
    const all90 = calculateKpiSummary(DAILY_METRICS, "90d", "All");
    const meta30 = calculateKpiSummary(DAILY_METRICS, "30d", "Meta Ads");

    expect(all90.revenue.current).toBeGreaterThan(all30.revenue.current);
    expect(all30.revenue.current).toBeGreaterThan(meta30.revenue.current);
  });
});

describe("Funnel and Channel Attribution calculations", () => {
  it("computes monotonic funnel counts and accurate step drop-off percentages", () => {
    const funnel = calculateFunnel(DAILY_METRICS, "30d", "All");

    expect(funnel).toHaveLength(5);
    expect(funnel[0].id).toBe("impressions");
    expect(funnel[4].id).toBe("paid");
    expect(funnel[0].percentOfTop).toBe(100);
    expect(funnel[0].dropOffRate).toBe(0);

    for (let i = 1; i < funnel.length; i++) {
      expect(funnel[i].count).toBeLessThanOrEqual(funnel[i - 1].count);
      expect(funnel[i].stepConversionRate + funnel[i].dropOffRate).toBeCloseTo(100, 4);
    }
  });

  it("aggregates attribution for all 5 channels or a single filtered channel", () => {
    const all = aggregateChannelAttribution(DAILY_METRICS, "30d", "All");
    const googleOnly = aggregateChannelAttribution(DAILY_METRICS, "30d", "Google Ads");

    expect(all).toHaveLength(5);
    expect(googleOnly).toHaveLength(1);
    expect(googleOnly[0].channel).toBe("Google Ads");
    expect(googleOnly[0].roas).toBeGreaterThan(0);
  });
});

describe("Campaign filtering, sorting, and CSV export", () => {
  it("filters by search query, status, and channel and sorts numerically", () => {
    const filtered = filterAndSortCampaigns(CAMPAIGNS, {
      search: "Search",
      status: "Active",
      channel: "Google Ads",
      sortBy: "roas",
      sortDir: "desc",
    });

    expect(filtered.length).toBeGreaterThan(0);
    expect(filtered.every((c) => c.channel === "Google Ads" && c.status === "Active")).toBe(true);
  });

  it("escapes commas and double quotes in RFC-4180 CSV output", () => {
    const specialCampaign: Campaign = {
      id: "CMP-999",
      name: 'Q2 "Hero", Retargeting Campaign',
      channel: "Meta Ads",
      status: "Active",
      spend: 1234.5,
      revenue: 5678.9,
      impressions: 100000,
      clicks: 2500,
      conversions: 100,
      ctr: 2.5,
      roas: 4.6,
      cac: 12.35,
      updatedAt: "2025-05-15",
    };

    const csv = campaignsToCsv([specialCampaign]);
    const lines = csv.split("\n");

    expect(lines).toHaveLength(2);
    expect(lines[0]).toContain("Campaign Name,Channel,Status");
    expect(lines[1]).toContain('"Q2 ""Hero"", Retargeting Campaign"');
    expect(lines[1]).toContain("1234.50,5678.90,4.60,12.35,2.50");
  });
});
