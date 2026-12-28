import { describe, it, expect } from "vitest";
import {
  calculateAccessoriesFeeVnd,
  calculateOrderTotals,
  type CouponInput,
} from "@/lib/pricing";

describe("Server-side Integer VND Pricing Engine", () => {
  it("computes subtotal, accessories, shipping, and free-shipping threshold accurately", () => {
    const result = calculateOrderTotals({
      items: [
        {
          productId: "p1",
          categoryId: "c1",
          unitPriceVnd: 420000,
          quantity: 2,
          accessoryCodes: ["number-candle", "greeting-card"],
        },
      ],
      deliveryMethod: "DELIVERY",
      deliveryZone: {
        isSupported: true,
        baseFeeVnd: 35000,
        freeShippingThresholdVnd: 800000,
        multiTierSurchargeVnd: 45000,
      },
      isRushOrder: false,
      rushOrderSurchargeVnd: 80000,
    });

    expect(result.subtotalVnd).toBe(840000);
    expect(result.accessoriesFeeVnd).toBe((25000 + 30000) * 2);
    expect(result.shippingFeeVnd).toBe(0); // 950,000 >= 800,000 free threshold
    expect(result.totalVnd).toBe(950000);
    expect(Number.isInteger(result.totalVnd)).toBe(true);
  });

  it("applies multi-tier chilled car surcharge and deposit requirement", () => {
    const result = calculateOrderTotals({
      items: [
        {
          productId: "p15",
          categoryId: "c5",
          unitPriceVnd: 850000,
          quantity: 1,
          accessoryCodes: [],
          isMultiTier: true,
        },
      ],
      deliveryMethod: "DELIVERY",
      deliveryZone: {
        isSupported: true,
        baseFeeVnd: 35000,
        freeShippingThresholdVnd: 800000,
        multiTierSurchargeVnd: 45000,
      },
      isRushOrder: true,
      rushOrderSurchargeVnd: 80000,
      depositThresholdVnd: 1000000,
      depositPercentage: 50,
    });

    // Multi-tier does NOT qualify for complimentary standard shipping + incurs multi-tier surcharge
    expect(result.shippingFeeVnd).toBe(80000);
    expect(result.rushFeeVnd).toBe(80000);
    expect(result.totalVnd).toBe(1010000);
    expect(result.depositRequiredVnd).toBe(505000);
  });

  it("enforces percentage coupon maxDiscount cap and minOrder rule", () => {
    const now = new Date("2026-12-28T09:00:00+07:00");
    const coupon: CouponInput = {
      id: "cp1",
      code: "MAISON10",
      discountType: "PERCENTAGE",
      discountValue: 10,
      minOrderVnd: 400000,
      maxDiscountVnd: 120000,
      startsAt: new Date("2026-01-01T00:00:00Z"),
      endsAt: new Date("2027-01-01T00:00:00Z"),
      usageLimit: 100,
      perUserLimit: 2,
      usedCount: 5,
      userRedemptionCount: 0,
      applicableCategoryIds: [],
      applicableProductIds: [],
      isActive: true,
    };

    const bigOrder = calculateOrderTotals({
      items: [{ unitPriceVnd: 1600000, quantity: 1, accessoryCodes: [] }],
      deliveryMethod: "PICKUP",
      isRushOrder: false,
      rushOrderSurchargeVnd: 0,
      coupon,
      now,
    });
    expect(bigOrder.discountVnd).toBe(120000); // capped at maxDiscountVnd
    expect(bigOrder.totalVnd).toBe(1480000);

    const smallOrder = calculateOrderTotals({
      items: [{ unitPriceVnd: 350000, quantity: 1, accessoryCodes: [] }],
      deliveryMethod: "PICKUP",
      isRushOrder: false,
      rushOrderSurchargeVnd: 0,
      coupon,
      now,
    });
    expect(smallOrder.couponError).toBe("MIN_ORDER_NOT_MET");
    expect(smallOrder.discountVnd).toBe(0);
  });

  it("ignores duplicate or unknown accessory codes cleanly", () => {
    expect(
      calculateAccessoriesFeeVnd(["number-candle", "number-candle", "bogus-code"])
    ).toBe(25000);
  });
});
