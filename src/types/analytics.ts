export type Channel =
  | "Meta Ads"
  | "Google Ads"
  | "LinkedIn"
  | "Email"
  | "Organic";

export type ChannelFilter = "All" | Channel;

export type DateRange = "7d" | "30d" | "90d";

export interface DailyMetric {
  date: string; // YYYY-MM-DD
  channel: Channel;
  spend: number;
  revenue: number;
  impressions: number;
  clicks: number;
  signups: number;
  activated: number;
  paid: number;
}

export interface KpiMetricValue {
  current: number;
  previous: number;
  deltaPercent: number;
}

export interface KpiSummary {
  totalSpend: KpiMetricValue;
  revenue: KpiMetricValue;
  blendedRoas: KpiMetricValue;
  cac: KpiMetricValue;
  conversionRate: KpiMetricValue;
}

export interface TimeSeriesPoint {
  date: string;
  label: string;
  revenue: number;
  spend: number;
  conversions: number;
  roas: number;
}

export interface ChannelAttributionPoint {
  channel: Channel;
  spend: number;
  revenue: number;
  conversions: number;
  roas: number;
  cac: number;
}

export interface FunnelStep {
  id: "impressions" | "clicks" | "signups" | "activated" | "paid";
  label: string;
  count: number;
  percentOfTop: number;
  stepConversionRate: number; // % of previous step that converted
  dropOffRate: number; // % of previous step that dropped off
}

export type ExperimentStatus = "Running" | "Paused" | "Winner Shipped";

export type ExperimentPreviewType =
  | "checkout-trust"
  | "annual-billing"
  | "hero-social-proof"
  | "onboarding-checklist";

export interface ExperimentVariant {
  id: "A" | "B";
  name: string;
  description: string;
  visitors: number;
  conversions: number;
}

export interface Experiment {
  id: string;
  key: string;
  name: string;
  hypothesis: string;
  primaryMetric: string;
  channel: Channel | "All";
  status: ExperimentStatus;
  trafficSplitB: number; // 0 to 100 (% allocated to Variant B)
  startedAt: string;
  previewType: ExperimentPreviewType;
  variantA: ExperimentVariant;
  variantB: ExperimentVariant;
}

export interface SignificanceResult {
  controlRate: number;
  variantRate: number;
  relativeLift: number; // percentage e.g., +18.5
  absoluteLift: number; // percentage points e.g., +1.2
  zScore: number;
  pValue: number;
  confidence: number; // 0 to 100
  isSignificant: boolean;
  winner: "variant" | "control" | "inconclusive";
  hasAdequateSample: boolean;
}

export type CampaignStatus = "Active" | "Paused" | "Completed";

export interface Campaign {
  id: string;
  name: string;
  channel: Channel;
  status: CampaignStatus;
  spend: number;
  revenue: number;
  impressions: number;
  clicks: number;
  conversions: number;
  ctr: number; // percentage e.g., 2.45
  roas: number; // multiplier e.g., 4.2
  cac: number; // dollars per conversion
  updatedAt: string;
}

export type CampaignSortField =
  | "spend"
  | "roas"
  | "cac"
  | "ctr"
  | "conversions"
  | "revenue";

export type SortDirection = "asc" | "desc";

export interface CampaignFilterOptions {
  search: string;
  status: "All" | CampaignStatus;
  channel: ChannelFilter;
  sortBy: CampaignSortField;
  sortDir: SortDirection;
}
