import { describe, expect, it } from "vitest";
import {
  buildLoyaltyProgress,
  calculateEarnedPoints,
  calculateLoyaltyRedemption,
  resolveLoyaltyTier,
} from "@/lib/loyalty";
import { calculateOrderTotals } from "@/lib/pricing";

describe("Maison Rewards — Loyalty Calculation & Tier Rules", () => {
  it("earns 1 point per 10,000 VND of net merchandise paid (excluding shipping, voucher & points discount)", () => {
    // Exact spec example: 450,000đ net -> 45 points
    expect(
      calculateEarnedPoints({
        subtotalVnd: 450000,
        accessoriesFeeVnd: 0,
        voucherDiscountVnd: 0,
        pointsDiscountVnd: 0,
      })
    ).toBe(45);

    // Excludes voucher and points discount cleanly
    expect(
      calculateEarnedPoints({
        subtotalVnd: 500000,
        accessoriesFeeVnd: 30000,
        voucherDiscountVnd: 50000,
        pointsDiscountVnd: 22500,
      })
    ).toBe(45); // floor((530000 - 50000 - 22500) / 10000) = floor(457500 / 10000) = 45
  });

  it("redeems points at 500 VND/pt capped at 20% of merchandise after voucher and never above balance", () => {
    // Spec example: 45 pts -> 22,500đ on 450,000đ order (20% cap = 90,000đ)
    const normal = calculateLoyaltyRedemption({
      merchandiseAfterVoucherVnd: 450000,
      availablePointsBalance: 45,
      requestedPoints: 45,
    });
    expect(normal.appliedPoints).toBe(45);
    expect(normal.pointsDiscountVnd).toBe(22500);
    expect(normal.exceededBalance).toBe(false);
    expect(normal.exceededCap).toBe(false);

    // 20% cap enforcement: 200,000đ order -> max 40,000đ -> max 80 points
    const capped = calculateLoyaltyRedemption({
      merchandiseAfterVoucherVnd: 200000,
      availablePointsBalance: 500,
      requestedPoints: 120,
    });
    expect(capped.maxRedeemablePoints).toBe(80);
    expect(capped.appliedPoints).toBe(80);
    expect(capped.pointsDiscountVnd).toBe(40000);
    expect(capped.exceededCap).toBe(true);

    // Insufficient balance flag
    const overBalance = calculateLoyaltyRedemption({
      merchandiseAfterVoucherVnd: 1000000,
      availablePointsBalance: 30,
      requestedPoints: 50,
    });
    expect(overBalance.appliedPoints).toBe(30);
    expect(overBalance.exceededBalance).toBe(true);
  });

  it("resolves membership tiers strictly from lifetimePoints (Member < 200, Silver >= 200, Gold >= 500)", () => {
    expect(resolveLoyaltyTier(0)).toBe("MEMBER");
    expect(resolveLoyaltyTier(199)).toBe("MEMBER");
    expect(resolveLoyaltyTier(200)).toBe("SILVER");
    expect(resolveLoyaltyTier(499)).toBe("SILVER");
    expect(resolveLoyaltyTier(500)).toBe("GOLD");

    // Balance spent down to 0, but lifetimePoints is 250 -> still SILVER!
    const progress = buildLoyaltyProgress(0, 250);
    expect(progress.tier).toBe("SILVER");
    expect(progress.nextTier).toBe("GOLD");
    expect(progress.pointsToNextTier).toBe(250);
    expect(progress.progressPercent).toBe(17);
  });

  it("integrates loyalty redemption cleanly into authoritative calculateOrderTotals", () => {
    const totals = calculateOrderTotals({
      items: [{ unitPriceVnd: 450000, quantity: 1, accessoryCodes: [] }],
      deliveryMethod: "DELIVERY",
      deliveryZone: {
        isSupported: true,
        baseFeeVnd: 35000,
        freeShippingThresholdVnd: 800000,
        multiTierSurchargeVnd: 45000,
      },
      isRushOrder: false,
      rushOrderSurchargeVnd: 0,
      availableLoyaltyPoints: 45,
      requestedLoyaltyPoints: 45,
    });
    expect(totals.pointsRedeemed).toBe(45);
    expect(totals.pointsDiscountVnd).toBe(22500);
    expect(totals.totalVnd).toBe(450000 - 22500 + 35000);
    // Earned excludes shipping (35,000đ) and points discount (22,500đ): floor(427500 / 10000) = 42
    expect(totals.estimatedPointsEarned).toBe(42);
  });
});
