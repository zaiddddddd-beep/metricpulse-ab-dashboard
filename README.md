# MetricPulse — A/B Testing & Campaign Analytics Dashboard

**MetricPulse** is an executive-grade MarTech & Growth Engineering analytics suite built with Next.js 15 (App Router), React 19, TypeScript (strict), Tailwind CSS, and Recharts. It unifies multi-channel campaign attribution, conversion funnel diagnostics, and live A/B experimentation with real-time statistical significance testing.

---

## Growth Engineering & MarTech Outcomes

### 1. Statistical Rigor (Two-Proportion Z-Test)
Experiment decisions are powered by a deterministic, client-side **two-proportion z-test** (`src/lib/statistics.ts`) using the Abramowitz & Stegun 7.1.26 normal CDF approximation (accuracy $< 1.5 \times 10^{-7}$):
- Computes **Control & Variant conversion rates**, **Relative Lift (%)**, **Absolute Lift (pp)**, **Z-Score**, **Two-Tailed P-Value**, and **Confidence (%)**.
- Enforces a minimum sample guard ($n \ge 100$ per arm) before declaring a statistically significant winner at $\alpha = 0.05$, preventing premature peeking bias.
- Includes an interactive **Live Preview Sandbox** where switching between Variant A and Variant B updates an embedded marketing component and simulates real-time telemetry events (`+1 Visit`, `+1 Conversion`, `Burst +50`) that immediately recalculate significance.

### 2. Multi-Channel Attribution & Funnel Diagnostics
- **Executive KPI Strip**: Dynamically recalculates **Attributed Revenue**, **Total Spend**, **Blended ROAS**, **Blended CAC**, and **Click-to-Paid CVR** across `7D`, `30D`, and `90D` windows and 5 acquisition channels (`Meta Ads`, `Google Ads`, `LinkedIn`, `Email`, `Organic`), comparing each window against its exact prior period.
- **Channel Attribution**: Dual-axis Recharts visualization surfacing ROAS efficiency alongside paid conversion volume per channel.
- **5-Stage Conversion Funnel**: Tracks `Impressions → Clicks → Signups → Activated → Paid` with step-to-step conversion and drop-off percentages.

### 3. Data-Dense UI Performance & Operational Ergonomics
- Memoized aggregation pipelines (`useMemo`) prevent unnecessary chart and table recalculations across 180 days of multi-channel time-series data.
- Tabular numerals (`tabular-nums`) keep financial and conversion metrics aligned without layout jitter during live event bursts.
- Sortable, searchable, paginated Campaign Table with RFC-4180 compliant **Export CSV** for downstream BI / spreadsheet workflows.
- Persistent Dark / Light mode toggle (`localStorage`) tuned for high contrast in both themes.

---

## Tech Stack
- **Framework**: Next.js 15 (App Router, static export ready) & React 19
- **Language**: TypeScript 5 (`strict: true`, zero `any`)
- **Styling**: Tailwind CSS v3 + `lucide-react`
- **Charts**: Recharts 2.15
- **Testing**: Vitest + React Testing Library + jsdom

---

## Local Development & Verification

```bash
# Install dependencies
npm install

# Run unit & UI integration tests
npm test

# Start local dev server
npm run dev

# Build static production bundle (outputs ./out)
npm run build
```

---

## Deployment

### GitHub Pages (Included Workflow)
This repository is configured for **100% static export** (`output: "export"`, `trailingSlash: true`, `images: { unoptimized: true }`) and includes `.github/workflows/deploy.yml`.

1. Push this project to a GitHub repository with default branch `main`.
2. In GitHub → **Settings → Pages**, set **Source** to **GitHub Actions**.
3. Every push to `main` runs `npm test`, builds `./out` with `NEXT_PUBLIC_BASE_PATH="/<repo-name>"`, and deploys automatically to GitHub Pages.

### Vercel
1. Import the repository in Vercel.
2. Leave `NEXT_PUBLIC_BASE_PATH` unset (defaults to `""`).
3. Vercel automatically detects Next.js and deploys.
