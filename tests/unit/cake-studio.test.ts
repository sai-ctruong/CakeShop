import { describe, it, expect } from "vitest";
import {
  evaluateCustomCake,
  type CustomCakeConfiguration,
} from "@/lib/cake-studio-rules";

const baseConfig: CustomCakeConfiguration = {
  shape: "ROUND",
  diameterCm: 16,
  tiers: 1,
  spongeFlavor: "madagascar-vanilla",
  fillingFlavor: "strawberry-compote",
  creamType: "swiss-buttercream",
  creamColorHex: "#F7F1E5",
  borderStyle: "smooth",
  toppings: ["sugar-pearls"],
  fruits: ["strawberries"],
  flowers: [],
  candles: [],
  inscriptionText: "Happy Birthday",
  inscriptionColorHex: "#34241F",
  decorationStyle: "minimalist-french",
};

describe("Interactive Cake Studio Business Rules", () => {
  it("accepts a valid single-tier cake and computes integer VND price", () => {
    const res = evaluateCustomCake(baseConfig);
    expect(res.valid).toBe(true);
    expect(res.issues).toHaveLength(0);
    expect(res.requiresQuote).toBe(false);
    expect(res.estimatedPriceVnd).toBeGreaterThan(440000);
    expect(res.estimatedPriceVnd % 1000).toBe(0);
  });

  it("rejects incompatible 2-tier cake on 12cm diameter", () => {
    const res = evaluateCustomCake({
      ...baseConfig,
      diameterCm: 12,
      tiers: 2,
    });
    expect(res.valid).toBe(false);
    expect(res.issues.some((i) => i.code === "INCOMPATIBLE_TIER_DIAMETER")).toBe(
      true
    );
  });

  it("rejects Chantilly cream for multi-tier cakes and Lambeth piping", () => {
    const res = evaluateCustomCake({
      ...baseConfig,
      diameterCm: 20,
      tiers: 2,
      creamType: "chantilly",
      borderStyle: "lambeth",
    });
    expect(res.valid).toBe(false);
    expect(
      res.issues.some((i) => i.code === "CHANTILLY_MULTITIER_UNSUPPORTED")
    ).toBe(true);
    expect(
      res.issues.some((i) => i.code === "LAMBETH_REQUIRES_BUTTERCREAM")
    ).toBe(true);
  });

  it("enforces inscription length cap scaled by diameter and heart shape", () => {
    const res = evaluateCustomCake({
      ...baseConfig,
      shape: "HEART",
      diameterCm: 12,
      inscriptionText: "This inscription is much too long for a 12cm heart cake",
    });
    expect(res.valid).toBe(false);
    expect(res.issues.some((i) => i.code === "INSCRIPTION_TOO_LONG")).toBe(true);
  });

  it("routes 3-tier complex cakes to chef quote status with deposit calculation", () => {
    const res = evaluateCustomCake({
      ...baseConfig,
      diameterCm: 20,
      tiers: 3,
    });
    expect(res.valid).toBe(true);
    expect(res.requiresQuote).toBe(true);
    expect(res.depositRequiredVnd).toBeGreaterThan(0);
    expect(res.preparationHours).toBe(48);
  });
});
