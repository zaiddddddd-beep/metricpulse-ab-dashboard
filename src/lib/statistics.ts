import type { SignificanceResult } from "@/types/analytics";

/**
 * Standard normal cumulative distribution function Φ(z)
 * Uses Abramowitz & Stegun formula 7.1.26 (max error < 1.5e-7).
 */
export function normalCdf(z: number): number {
  const sign = z < 0 ? -1 : 1;
  const absZ = Math.abs(z) / Math.SQRT2;

  const a1 = 0.254829592;
  const a2 = -0.284496736;
  const a3 = 1.421413741;
  const a4 = -1.453152027;
  const a5 = 1.061405429;
  const p = 0.3275911;

  const t = 1.0 / (1.0 + p * absZ);
  const erf =
    1.0 -
    ((((a5 * t + a4) * t + a3) * t + a2) * t + a1) *
      t *
      Math.exp(-absZ * absZ);

  return 0.5 * (1.0 + sign * erf);
}

/**
 * Two-proportion z-test for A/B experiment statistical significance.
 * Tests H0: p_variant = p_control vs H1: p_variant != p_control (two-tailed).
 */
export function calculateSignificance(
  controlVisitors: number,
  controlConversions: number,
  variantVisitors: number,
  variantConversions: number,
  alpha = 0.05
): SignificanceResult {
  const safeControlN = Math.max(0, Math.floor(controlVisitors));
  const safeVariantN = Math.max(0, Math.floor(variantVisitors));
  const safeControlC = Math.min(safeControlN, Math.max(0, Math.floor(controlConversions)));
  const safeVariantC = Math.min(safeVariantN, Math.max(0, Math.floor(variantConversions)));

  if (safeControlN === 0 || safeVariantN === 0) {
    return {
      controlRate: 0,
      variantRate: 0,
      relativeLift: 0,
      absoluteLift: 0,
      zScore: 0,
      pValue: 1,
      confidence: 0,
      isSignificant: false,
      winner: "inconclusive",
      hasAdequateSample: false,
    };
  }

  const p1 = safeControlC / safeControlN;
  const p2 = safeVariantC / safeVariantN;
  const absoluteLift = (p2 - p1) * 100;
  const relativeLift = p1 > 0 ? ((p2 - p1) / p1) * 100 : p2 > 0 ? 100 : 0;

  const pooledP = (safeControlC + safeVariantC) / (safeControlN + safeVariantN);
  const standardError = Math.sqrt(
    pooledP * (1 - pooledP) * (1 / safeControlN + 1 / safeVariantN)
  );

  let zScore = 0;
  let pValue = 1;

  if (standardError > 0) {
    zScore = (p2 - p1) / standardError;
    pValue = Math.min(1, Math.max(0, 2 * (1 - normalCdf(Math.abs(zScore)))));
  }

  const confidence = Math.max(0, Math.min(99.99, (1 - pValue) * 100));
  const hasAdequateSample = safeControlN >= 100 && safeVariantN >= 100;
  const isSignificant = pValue < alpha && hasAdequateSample;

  let winner: SignificanceResult["winner"] = "inconclusive";
  if (isSignificant) {
    winner = p2 > p1 ? "variant" : "control";
  }

  return {
    controlRate: p1 * 100,
    variantRate: p2 * 100,
    relativeLift,
    absoluteLift,
    zScore,
    pValue,
    confidence,
    isSignificant,
    winner,
    hasAdequateSample,
  };
}
