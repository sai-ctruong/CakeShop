import { ACCESSORY_OPTIONS, type AccessoryCode } from "./constants";
import { calculateEarnedPoints, calculateLoyaltyRedemption } from "./loyalty";

export interface PricedLineInput {
  productId?: string | null;
  categoryId?: string | null;
  unitPriceVnd: number;
  quantity: number;
  accessoryCodes: string[];
  isMultiTier?: boolean;
}

export interface CouponInput {
  id: string;
  code: string;
  discountType: "PERCENTAGE" | "FIXED_AMOUNT";
  discountValue: number;
  minOrderVnd: number;
  maxDiscountVnd: number | null;
  startsAt: Date;
  endsAt: Date;
  usageLimit: number | null;
  perUserLimit: number | null;
  usedCount: number;
  userRedemptionCount: number;
  applicableCategoryIds: string[];
  applicableProductIds: string[];
  isActive: boolean;
}

export interface DeliveryZonePricingInput {
  isSupported: boolean;
  baseFeeVnd: number;
  freeShippingThresholdVnd: number | null;
  multiTierSurchargeVnd: number;
}

export interface OrderPricingResult {
  subtotalVnd: number;
  accessoriesFeeVnd: number;
  discountVnd: number;
  pointsRedeemed: number;
  pointsDiscountVnd: number;
  maxRedeemablePoints: number;
  estimatedPointsEarned: number;
  shippingFeeVnd: number;
  rushFeeVnd: number;
  totalVnd: number;
  depositRequiredVnd: number;
  couponError?:
    | "INACTIVE"
    | "EXPIRED"
    | "NOT_STARTED"
    | "USAGE_LIMIT_REACHED"
    | "PER_USER_LIMIT_REACHED"
    | "MIN_ORDER_NOT_MET"
    | "NO_ELIGIBLE_ITEMS";
  loyaltyError?: "INSUFFICIENT_POINTS" | "EXCEEDS_MAX_DISCOUNT";
}

export function calculateAccessoriesFeeVnd(codes: string[]): number {
  const unique = Array.from(new Set(codes));
  return unique.reduce((total, code) => {
    const found = ACCESSORY_OPTIONS.find((a) => a.code === (code as AccessoryCode));
    return total + (found?.priceVnd ?? 0);
  }, 0);
}

export function calculateOrderTotals(params: {
  items: PricedLineInput[];
  deliveryMethod: "DELIVERY" | "PICKUP";
  deliveryZone?: DeliveryZonePricingInput | null;
  isRushOrder: boolean;
  rushOrderSurchargeVnd: number;
  coupon?: CouponInput | null;
  availableLoyaltyPoints?: number;
  requestedLoyaltyPoints?: number;
  depositThresholdVnd?: number;
  depositPercentage?: number;
  now?: Date;
}): OrderPricingResult {
  const now = params.now ?? new Date();
  let subtotalVnd = 0;
  let accessoriesFeeVnd = 0;
  let hasMultiTier = false;

  for (const item of params.items) {
    const qty = Math.max(1, Math.floor(item.quantity));
    subtotalVnd += Math.round(item.unitPriceVnd) * qty;
    accessoriesFeeVnd += calculateAccessoriesFeeVnd(item.accessoryCodes) * qty;
    if (item.isMultiTier) {
      hasMultiTier = true;
    }
  }

  const merchandiseTotal = subtotalVnd + accessoriesFeeVnd;

  // Evaluate coupon strictly server-side
  let discountVnd = 0;
  let couponError: OrderPricingResult["couponError"];

  if (params.coupon) {
    const c = params.coupon;
    if (!c.isActive) {
      couponError = "INACTIVE";
    } else if (now < c.startsAt) {
      couponError = "NOT_STARTED";
    } else if (now > c.endsAt) {
      couponError = "EXPIRED";
    } else if (c.usageLimit !== null && c.usedCount >= c.usageLimit) {
      couponError = "USAGE_LIMIT_REACHED";
    } else if (
      c.perUserLimit !== null &&
      c.userRedemptionCount >= c.perUserLimit
    ) {
      couponError = "PER_USER_LIMIT_REACHED";
    } else if (merchandiseTotal < c.minOrderVnd) {
      couponError = "MIN_ORDER_NOT_MET";
    } else {
      const hasRestriction =
        c.applicableCategoryIds.length > 0 || c.applicableProductIds.length > 0;

      const eligibleAmount = hasRestriction
        ? params.items.reduce((sum, item) => {
            const matchProd =
              item.productId && c.applicableProductIds.includes(item.productId);
            const matchCat =
              item.categoryId && c.applicableCategoryIds.includes(item.categoryId);
            if (matchProd || matchCat) {
              return (
                sum +
                Math.round(item.unitPriceVnd) * Math.max(1, Math.floor(item.quantity))
              );
            }
            return sum;
          }, 0)
        : merchandiseTotal;

      if (eligibleAmount <= 0) {
        couponError = "NO_ELIGIBLE_ITEMS";
      } else {
        if (c.discountType === "PERCENTAGE") {
          discountVnd = Math.floor((eligibleAmount * c.discountValue) / 100);
          if (c.maxDiscountVnd !== null) {
            discountVnd = Math.min(discountVnd, c.maxDiscountVnd);
          }
        } else {
          discountVnd = Math.min(c.discountValue, eligibleAmount);
        }
        discountVnd = Math.max(0, Math.min(discountVnd, merchandiseTotal));
      }
    }
  }

  // Evaluate Maison Rewards loyalty points strictly server-side
  const merchandiseAfterVoucher = Math.max(0, merchandiseTotal - discountVnd);
  const availablePoints = Math.max(0, Math.floor(params.availableLoyaltyPoints ?? 0));
  const requestedPoints = Math.max(0, Math.floor(params.requestedLoyaltyPoints ?? 0));

  const loyaltyEval = calculateLoyaltyRedemption({
    merchandiseAfterVoucherVnd: merchandiseAfterVoucher,
    availablePointsBalance: availablePoints,
    requestedPoints,
  });

  let loyaltyError: OrderPricingResult["loyaltyError"];
  if (requestedPoints > 0) {
    if (loyaltyEval.exceededBalance) {
      loyaltyError = "INSUFFICIENT_POINTS";
    } else if (loyaltyEval.exceededCap) {
      loyaltyError = "EXCEEDS_MAX_DISCOUNT";
    }
  }

  const pointsRedeemed = loyaltyEval.appliedPoints;
  const pointsDiscountVnd = loyaltyEval.pointsDiscountVnd;

  // Shipping fee
  let shippingFeeVnd = 0;
  if (params.deliveryMethod === "DELIVERY" && params.deliveryZone) {
    const zone = params.deliveryZone;
    const afterDiscount = Math.max(0, merchandiseTotal - discountVnd);
    const qualifiesFree =
      zone.freeShippingThresholdVnd !== null &&
      afterDiscount >= zone.freeShippingThresholdVnd &&
      !hasMultiTier;
    shippingFeeVnd = qualifiesFree ? 0 : zone.baseFeeVnd;
    if (hasMultiTier) {
      shippingFeeVnd += zone.multiTierSurchargeVnd;
    }
  }

  const rushFeeVnd = params.isRushOrder
    ? Math.max(0, Math.round(params.rushOrderSurchargeVnd))
    : 0;

  const totalVnd = Math.max(
    0,
    merchandiseTotal - discountVnd - pointsDiscountVnd + shippingFeeVnd + rushFeeVnd
  );

  const estimatedPointsEarned = calculateEarnedPoints({
    subtotalVnd,
    accessoriesFeeVnd,
    voucherDiscountVnd: discountVnd,
    pointsDiscountVnd,
  });

  const depositThreshold = params.depositThresholdVnd ?? 1000000;
  const depositPct = params.depositPercentage ?? 50;
  const depositRequiredVnd =
    totalVnd >= depositThreshold || hasMultiTier
      ? Math.round((totalVnd * depositPct) / 100 / 1000) * 1000
      : 0;

  return {
    subtotalVnd,
    accessoriesFeeVnd,
    discountVnd,
    pointsRedeemed,
    pointsDiscountVnd,
    maxRedeemablePoints: loyaltyEval.maxRedeemablePoints,
    estimatedPointsEarned,
    shippingFeeVnd,
    rushFeeVnd,
    totalVnd,
    depositRequiredVnd,
    couponError,
    loyaltyError,
  };
}
