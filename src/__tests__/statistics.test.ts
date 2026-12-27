import { describe, expect, it } from "vitest";
import { calculateSignificance, normalCdf } from "@/lib/statistics";

describe("normalCdf", () => {
  it("computes standard normal cumulative probabilities accurately", () => {
    expect(normalCdf(0)).toBeCloseTo(0.5, 6);
    expect(normalCdf(1.96)).toBeCloseTo(0.975, 3);
    expect(normalCdf(-1.96)).toBeCloseTo(0.025, 3);
    expect(normalCdf(2.576)).toBeCloseTo(0.995, 3);
  });
});

describe("calculateSignificance (two-proportion z-test)", () => {
  it("detects a statistically significant positive winner for Variant B", () => {
    // Control: 5.0% (500/10000), Variant: 6.2% (620/10000) -> +24% relative lift
    const result = calculateSignificance(10000, 500, 10000, 620);

    expect(result.controlRate).toBeCloseTo(5.0, 2);
    expect(result.variantRate).toBeCloseTo(6.2, 2);
    expect(result.relativeLift).toBeCloseTo(24.0, 1);
    expect(result.absoluteLift).toBeCloseTo(1.2, 2);
    expect(result.zScore).toBeGreaterThan(3.5);
    expect(result.pValue).toBeLessThan(0.001);
    expect(result.confidence).toBeGreaterThan(99.9);
    expect(result.isSignificant).toBe(true);
    expect(result.winner).toBe("variant");
  });

  it("detects a statistically significant negative lift where Control wins", () => {
    const result = calculateSignificance(5000, 350, 5000, 250);

    expect(result.relativeLift).toBeLessThan(0);
    expect(result.zScore).toBeLessThan(-3);
    expect(result.pValue).toBeLessThan(0.01);
    expect(result.isSignificant).toBe(true);
    expect(result.winner).toBe("control");
  });

  it("returns inconclusive when differences are within random noise", () => {
    const result = calculateSignificance(1000, 50, 1000, 53);

    expect(result.isSignificant).toBe(false);
    expect(result.winner).toBe("inconclusive");
    expect(result.pValue).toBeGreaterThan(0.05);
  });

  it("handles zero visitors safely without NaN or Infinity", () => {
    const result = calculateSignificance(0, 0, 500, 25);

    expect(result.controlRate).toBe(0);
    expect(result.variantRate).toBe(0);
    expect(result.zScore).toBe(0);
    expect(result.pValue).toBe(1);
    expect(result.isSignificant).toBe(false);
    expect(result.winner).toBe("inconclusive");
  });

  it("prevents false winners when sample size is below minimum threshold", () => {
    const result = calculateSignificance(20, 2, 20, 10);

    expect(result.hasAdequateSample).toBe(false);
    expect(result.isSignificant).toBe(false);
    expect(result.winner).toBe("inconclusive");
  });
});
