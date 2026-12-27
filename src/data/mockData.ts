import type { Campaign, Channel, DailyMetric, Experiment } from "@/types/analytics";

/**
 * Deterministic PRNG (Mulberry32) so SSR and client hydration produce
 * identical datasets and tests are 100% reproducible.
 */
function createSeededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface ChannelProfile {
  channel: Channel;
  baseSpend: number;
  roasMean: number;
  ctr: number;
  signupRate: number;
  activationRate: number;
  paidRate: number;
  cpm: number;
}

const CHANNEL_PROFILES: readonly ChannelProfile[] = [
  {
    channel: "Meta Ads",
    baseSpend: 4200,
    roasMean: 3.45,
    ctr: 0.021,
    signupRate: 0.145,
    activationRate: 0.48,
    paidRate: 0.24,
    cpm: 14.5,
  },
  {
    channel: "Google Ads",
    baseSpend: 5100,
    roasMean: 4.35,
    ctr: 0.044,
    signupRate: 0.185,
    activationRate: 0.54,
    paidRate: 0.29,
    cpm: 28.0,
  },
  {
    channel: "LinkedIn",
    baseSpend: 2850,
    roasMean: 2.75,
    ctr: 0.013,
    signupRate: 0.16,
    activationRate: 0.58,
    paidRate: 0.31,
    cpm: 36.0,
  },
  {
    channel: "Email",
    baseSpend: 520,
    roasMean: 11.4,
    ctr: 0.068,
    signupRate: 0.24,
    activationRate: 0.62,
    paidRate: 0.36,
    cpm: 6.2,
  },
  {
    channel: "Organic",
    baseSpend: 680,
    roasMean: 9.2,
    ctr: 0.052,
    signupRate: 0.195,
    activationRate: 0.56,
    paidRate: 0.27,
    cpm: 4.8,
  },
];

function generateDailyMetrics(): DailyMetric[] {
  const rand = createSeededRandom(20250515);
  const metrics: DailyMetric[] = [];
  const totalDays = 180;
  // End date anchor: 2025-05-15 (stable deterministic dataset)
  const endDate = new Date("2025-05-15T00:00:00Z");

  for (let offset = totalDays - 1; offset >= 0; offset--) {
    const current = new Date(endDate);
    current.setUTCDate(endDate.getUTCDate() - offset);
    const isoDate = current.toISOString().slice(0, 10);
    const dayOfWeek = current.getUTCDay();
    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;

    // Gentle upward growth trend across the 180-day window (+16% from start to end)
    const progress = (totalDays - 1 - offset) / (totalDays - 1);
    const growthMultiplier = 0.92 + progress * 0.18;

    for (const profile of CHANNEL_PROFILES) {
      const weekendFactor =
        profile.channel === "LinkedIn"
          ? isWeekend
            ? 0.62
            : 1.08
          : isWeekend
            ? 0.88
            : 1.04;

      const noise = 0.86 + rand() * 0.28;
      const spend = Math.round(
        profile.baseSpend * growthMultiplier * weekendFactor * noise
      );

      const roasNoise = 0.88 + rand() * 0.25;
      // Slight efficiency improvement in recent period
      const efficiencyBoost = 0.96 + progress * 0.09;
      const revenue = Math.round(
        spend * profile.roasMean * roasNoise * efficiencyBoost
      );

      const impressions = Math.max(
        1000,
        Math.round((spend / profile.cpm) * 1000 * (0.9 + rand() * 0.2))
      );
      const clicks = Math.max(
        50,
        Math.round(impressions * profile.ctr * (0.9 + rand() * 0.2))
      );
      const signups = Math.max(
        10,
        Math.round(clicks * profile.signupRate * (0.9 + rand() * 0.2))
      );
      const activated = Math.max(
        5,
        Math.round(signups * profile.activationRate * (0.92 + rand() * 0.16))
      );
      const paid = Math.max(
        2,
        Math.round(activated * profile.paidRate * (0.9 + rand() * 0.2))
      );

      metrics.push({
        date: isoDate,
        channel: profile.channel,
        spend,
        revenue,
        impressions,
        clicks,
        signups,
        activated,
        paid,
      });
    }
  }

  return metrics;
}

export const DAILY_METRICS: readonly DailyMetric[] = generateDailyMetrics();

export const INITIAL_EXPERIMENTS: readonly Experiment[] = [
  {
    id: "exp-checkout-trust",
    key: "checkout_trust_badges_v2",
    name: "Checkout Trust Badges",
    hypothesis:
      "Adding SOC2, 256-bit SSL, and 30-day money-back guarantee badges directly below the primary checkout CTA reduces payment anxiety and lifts paid conversion.",
    primaryMetric: "Checkout Completion Rate",
    channel: "Meta Ads",
    status: "Running",
    trafficSplitB: 50,
    startedAt: "2025-04-28",
    previewType: "checkout-trust",
    variantA: {
      id: "A",
      name: "Control (Minimal Checkout)",
      description: "Standard order summary with single payment CTA button.",
      visitors: 6420,
      conversions: 289,
    },
    variantB: {
      id: "B",
      name: "Variant B (Trust Stack)",
      description: "Inline security seals, SOC2 badge, and 30-day refund assurance.",
      visitors: 6385,
      conversions: 358,
    },
  },
  {
    id: "exp-annual-billing",
    key: "pricing_annual_default_toggle",
    name: "Annual Billing Default",
    hypothesis:
      "Pre-selecting annual billing with a highlighted 'Save 20%' pill increases upfront ACV without depressing overall trial-to-paid conversion.",
    primaryMetric: "Paid Plan Upgrade Rate",
    channel: "Google Ads",
    status: "Running",
    trafficSplitB: 60,
    startedAt: "2025-05-02",
    previewType: "annual-billing",
    variantA: {
      id: "A",
      name: "Control (Monthly Default)",
      description: "Pricing toggle defaults to monthly billing ($49/mo).",
      visitors: 4810,
      conversions: 212,
    },
    variantB: {
      id: "B",
      name: "Variant B (Annual Default)",
      description: "Pricing toggle defaults to annual billing ($39/mo + Save 20% pill).",
      visitors: 5190,
      conversions: 249,
    },
  },
  {
    id: "exp-hero-social-proof",
    key: "lp_hero_customer_proof_bar",
    name: "Hero Social Proof",
    hypothesis:
      "Surfacing G2 4.9 rating and live customer adoption counter directly beneath the hero CTA increases landing page signup velocity.",
    primaryMetric: "Landing Page Signup Rate",
    channel: "Organic",
    status: "Winner Shipped",
    trafficSplitB: 100,
    startedAt: "2025-04-10",
    previewType: "hero-social-proof",
    variantA: {
      id: "A",
      name: "Control (Clean Hero)",
      description: "Headline, subhead, and primary CTA without inline proof.",
      visitors: 9240,
      conversions: 508,
    },
    variantB: {
      id: "B",
      name: "Variant B (G2 + Live Count)",
      description: "Adds 4.9/5 G2 badge, customer avatars, and '14,200+ growth teams'.",
      visitors: 9310,
      conversions: 642,
    },
  },
  {
    id: "exp-onboarding-checklist",
    key: "activation_guided_checklist",
    name: "Guided Activation Checklist",
    hypothesis:
      "Replacing the empty dashboard state with a 3-step interactive setup checklist accelerates time-to-first-event and Day-7 activation.",
    primaryMetric: "Day-7 Activation Rate",
    channel: "LinkedIn",
    status: "Paused",
    trafficSplitB: 35,
    startedAt: "2025-05-06",
    previewType: "onboarding-checklist",
    variantA: {
      id: "A",
      name: "Control (Docs Link)",
      description: "Standard welcome banner linking to SDK documentation.",
      visitors: 1840,
      conversions: 423,
    },
    variantB: {
      id: "B",
      name: "Variant B (3-Step Checklist)",
      description: "Interactive progress bar with one-click SDK snippet copy.",
      visitors: 1120,
      conversions: 274,
    },
  },
];

function buildCampaign(
  id: string,
  name: string,
  channel: Channel,
  status: Campaign["status"],
  spend: number,
  revenue: number,
  impressions: number,
  clicks: number,
  conversions: number,
  updatedAt: string
): Campaign {
  return {
    id,
    name,
    channel,
    status,
    spend,
    revenue,
    impressions,
    clicks,
    conversions,
    ctr: impressions > 0 ? Number(((clicks / impressions) * 100).toFixed(2)) : 0,
    roas: spend > 0 ? Number((revenue / spend).toFixed(2)) : 0,
    cac: conversions > 0 ? Number((spend / conversions).toFixed(2)) : 0,
    updatedAt,
  };
}

export const CAMPAIGNS: readonly Campaign[] = [
  buildCampaign("CMP-101", "Q2 Brand Search — Exact Match", "Google Ads", "Active", 34200, 184680, 742000, 39326, 982, "2025-05-15"),
  buildCampaign("CMP-102", "US Lookalike 1% — Trial Conversion", "Meta Ads", "Active", 28900, 106930, 1980000, 41580, 612, "2025-05-15"),
  buildCampaign("CMP-103", "VP Growth & CMO ABM — Enterprise", "LinkedIn", "Active", 24600, 73800, 620000, 8680, 196, "2025-05-14"),
  buildCampaign("CMP-104", "Non-Brand Competitor Comparison", "Google Ads", "Active", 21400, 81320, 510000, 18870, 415, "2025-05-15"),
  buildCampaign("CMP-105", "Dynamic Retargeting — Cart Abandoners", "Meta Ads", "Active", 14800, 68080, 890000, 24920, 468, "2025-05-15"),
  buildCampaign("CMP-106", "Lifecycle Onboarding Drip — Day 1-14", "Email", "Active", 3200, 44800, 415000, 31125, 384, "2025-05-15"),
  buildCampaign("CMP-107", "SEO Comparison Hub — Attribution Tools", "Organic", "Active", 4900, 52920, 680000, 38760, 410, "2025-05-14"),
  buildCampaign("CMP-108", "Spring Annual Upgrade Win-Back", "Email", "Completed", 2400, 31680, 290000, 20880, 246, "2025-05-08"),
  buildCampaign("CMP-109", "EMEA Performance Max — SaaS Leads", "Google Ads", "Active", 19500, 76050, 810000, 29160, 390, "2025-05-14"),
  buildCampaign("CMP-110", "Carousel UGC — Founder Stories", "Meta Ads", "Paused", 16200, 42120, 1240000, 22320, 245, "2025-05-11"),
  buildCampaign("CMP-111", "Sponsored Thought Leadership — RevOps", "LinkedIn", "Active", 18400, 51520, 480000, 6720, 148, "2025-05-13"),
  buildCampaign("CMP-112", "Interactive ROI Calculator — Organic", "Organic", "Active", 3800, 39140, 445000, 24920, 298, "2025-05-15"),
  buildCampaign("CMP-113", "YouTube Mid-Funnel Product Demo", "Google Ads", "Paused", 12800, 30720, 960000, 14400, 162, "2025-05-09"),
  buildCampaign("CMP-114", "IG Reels — 60s Analytics Teardown", "Meta Ads", "Active", 17600, 63360, 1420000, 32660, 389, "2025-05-15"),
  buildCampaign("CMP-115", "Webinar Registration — Experimentation", "LinkedIn", "Completed", 13900, 38920, 390000, 5850, 134, "2025-05-04"),
  buildCampaign("CMP-116", "Quarterly Product Release Digest", "Email", "Active", 1850, 21460, 260000, 17940, 192, "2025-05-12"),
  buildCampaign("CMP-117", "Technical Docs & SDK Organic Funnel", "Organic", "Active", 4100, 38540, 590000, 31270, 276, "2025-05-15"),
  buildCampaign("CMP-118", "Demand Gen — Lookalike High LTV", "Google Ads", "Active", 15900, 58830, 695000, 20850, 318, "2025-05-14"),
];
