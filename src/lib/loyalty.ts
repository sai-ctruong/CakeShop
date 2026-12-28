import {
  LoyaltyTier,
  LoyaltyTransactionType,
  OrderStatus,
  PaymentStatus,
  Prisma,
} from "@prisma/client";
import {
  LOYALTY_EARN_UNIT_VND,
  LOYALTY_MAX_DISCOUNT_PERCENT,
  LOYALTY_POINT_VALUE_VND,
  LOYALTY_TIER_THRESHOLDS,
} from "./constants";
import { prisma } from "./prisma";

export type LoyaltyTierCode = "MEMBER" | "SILVER" | "GOLD";

export interface LoyaltyProgressInfo {
  tier: LoyaltyTierCode;
  nextTier: LoyaltyTierCode | null;
  lifetimePoints: number;
  pointsBalance: number;
  pointsToNextTier: number;
  progressPercent: number;
}

export function resolveLoyaltyTier(lifetimePoints: number): LoyaltyTierCode {
  const safe = Math.max(0, Math.floor(lifetimePoints));
  if (safe >= LOYALTY_TIER_THRESHOLDS.GOLD) return "GOLD";
  if (safe >= LOYALTY_TIER_THRESHOLDS.SILVER) return "SILVER";
  return "MEMBER";
}

export function buildLoyaltyProgress(
  pointsBalance: number,
  lifetimePoints: number
): LoyaltyProgressInfo {
  const safeLifetime = Math.max(0, Math.floor(lifetimePoints));
  const safeBalance = Math.max(0, Math.floor(pointsBalance));
  const tier = resolveLoyaltyTier(safeLifetime);

  if (tier === "GOLD") {
    return {
      tier,
      nextTier: null,
      lifetimePoints: safeLifetime,
      pointsBalance: safeBalance,
      pointsToNextTier: 0,
      progressPercent: 100,
    };
  }

  if (tier === "SILVER") {
    const start = LOYALTY_TIER_THRESHOLDS.SILVER;
    const target = LOYALTY_TIER_THRESHOLDS.GOLD;
    const pct = Math.min(100, Math.round(((safeLifetime - start) / (target - start)) * 100));
    return {
      tier,
      nextTier: "GOLD",
      lifetimePoints: safeLifetime,
      pointsBalance: safeBalance,
      pointsToNextTier: Math.max(0, target - safeLifetime),
      progressPercent: Math.max(0, pct),
    };
  }

  const target = LOYALTY_TIER_THRESHOLDS.SILVER;
  const pct = Math.min(100, Math.round((safeLifetime / target) * 100));
  return {
    tier,
    nextTier: "SILVER",
    lifetimePoints: safeLifetime,
    pointsBalance: safeBalance,
    pointsToNextTier: Math.max(0, target - safeLifetime),
    progressPercent: Math.max(0, pct),
  };
}

/**
 * Pure server-authoritative calculation for redeeming points:
 * - 1 point = 500đ
 * - Max discount = 20% of merchandise total after voucher (excluding shipping)
 * - Cannot exceed user's available pointsBalance
 */
export function calculateLoyaltyRedemption(params: {
  merchandiseAfterVoucherVnd: number;
  availablePointsBalance: number;
  requestedPoints: number;
}): {
  maxRedeemablePoints: number;
  appliedPoints: number;
  pointsDiscountVnd: number;
  exceededBalance: boolean;
  exceededCap: boolean;
} {
  const netMerch = Math.max(0, Math.floor(params.merchandiseAfterVoucherVnd));
  const balance = Math.max(0, Math.floor(params.availablePointsBalance));
  const requested = Math.max(0, Math.floor(params.requestedPoints));

  const maxDiscountVnd = Math.floor((netMerch * LOYALTY_MAX_DISCOUNT_PERCENT) / 100);
  const maxPointsByCap = Math.floor(maxDiscountVnd / LOYALTY_POINT_VALUE_VND);
  const maxRedeemablePoints = Math.max(0, Math.min(balance, maxPointsByCap));

  const appliedPoints = Math.min(requested, maxRedeemablePoints);
  const pointsDiscountVnd = appliedPoints * LOYALTY_POINT_VALUE_VND;

  return {
    maxRedeemablePoints,
    appliedPoints,
    pointsDiscountVnd,
    exceededBalance: requested > balance,
    exceededCap: requested > maxPointsByCap,
  };
}

/**
 * Pure server-authoritative calculation for earning points:
 * - Every 10,000đ of net merchandise paid (subtotal + accessories - voucher - points discount) earns 1 point.
 * - Excludes shipping fee and rush fee.
 */
export function calculateEarnedPoints(params: {
  subtotalVnd: number;
  accessoriesFeeVnd: number;
  voucherDiscountVnd: number;
  pointsDiscountVnd: number;
}): number {
  const netMerchandiseVnd = Math.max(
    0,
    Math.floor(params.subtotalVnd) +
      Math.floor(params.accessoriesFeeVnd) -
      Math.floor(params.voucherDiscountVnd) -
      Math.floor(params.pointsDiscountVnd)
  );
  return Math.floor(netMerchandiseVnd / LOYALTY_EARN_UNIT_VND);
}

/**
 * Ensure a LoyaltyAccount exists for a user (idempotent upsert).
 */
export async function getOrCreateLoyaltyAccount(
  userId: string,
  tx: Prisma.TransactionClient | typeof prisma = prisma
) {
  return tx.loyaltyAccount.upsert({
    where: { userId },
    update: {},
    create: {
      userId,
      pointsBalance: 0,
      lifetimePoints: 0,
      tier: LoyaltyTier.MEMBER,
    },
  });
}

/**
 * Atomically deduct redeemed points inside an active Prisma transaction.
 * Rejects concurrent overspend / negative balances via SQL conditional UPDATE.
 */
export async function redeemPointsInTx(
  tx: Prisma.TransactionClient,
  params: {
    userId: string;
    orderId: string;
    orderNumber: string;
    points: number;
    discountVnd: number;
  }
) {
  if (params.points <= 0) return null;

  const account = await getOrCreateLoyaltyAccount(params.userId, tx);
  const dedupeKey = `order:${params.orderId}:REDEEM`;

  const existingTx = await tx.loyaltyTransaction.findUnique({
    where: { dedupeKey },
  });
  if (existingTx) return existingTx;

  const affected = await tx.$executeRaw(
    Prisma.sql`
      UPDATE "LoyaltyAccount"
      SET "pointsBalance" = "pointsBalance" - ${params.points},
          "updatedAt" = NOW()
      WHERE "id" = ${account.id}
        AND "pointsBalance" >= ${params.points}
    `
  );

  if (affected === 0) {
    throw new Error("INSUFFICIENT_LOYALTY_POINTS");
  }

  const updated = await tx.loyaltyAccount.findUniqueOrThrow({
    where: { id: account.id },
  });

  return tx.loyaltyTransaction.create({
    data: {
      accountId: account.id,
      userId: params.userId,
      orderId: params.orderId,
      type: LoyaltyTransactionType.REDEEM,
      pointsDelta: -params.points,
      balanceAfter: updated.pointsBalance,
      descriptionVi: `Đổi ${params.points} điểm giảm ${params.discountVnd.toLocaleString("vi-VN")}đ cho đơn #${params.orderNumber}`,
      descriptionEn: `Redeemed ${params.points} pts for ${params.discountVnd.toLocaleString("en-US")} VND off order #${params.orderNumber}`,
      dedupeKey,
    },
  });
}

/**
 * Award earned points when an order is BOTH COMPLETED and PAID.
 * Completely idempotent via dedupeKey (`order:${orderId}:EARN`).
 */
export async function awardOrderPointsIfEligible(
  orderId: string,
  txClient?: Prisma.TransactionClient
): Promise<{ awarded: boolean; points: number; upgradedTier?: LoyaltyTierCode | null }> {
  const runner = async (tx: Prisma.TransactionClient) => {
    const order = await tx.order.findUnique({ where: { id: orderId } });
    if (!order || !order.userId) return { awarded: false, points: 0 };
    if (order.status !== OrderStatus.COMPLETED || order.paymentStatus !== PaymentStatus.PAID) {
      return { awarded: false, points: 0 };
    }
    if (order.pointsAwardedAt) {
      return { awarded: false, points: order.pointsEarned };
    }

    const dedupeKey = `order:${order.id}:EARN`;
    const already = await tx.loyaltyTransaction.findUnique({ where: { dedupeKey } });
    if (already) {
      return { awarded: false, points: order.pointsEarned };
    }

    const earnedPoints = calculateEarnedPoints({
      subtotalVnd: order.subtotalVnd,
      accessoriesFeeVnd: order.accessoriesFeeVnd,
      voucherDiscountVnd: order.discountVnd,
      pointsDiscountVnd: order.pointsDiscountVnd,
    });

    if (earnedPoints <= 0) {
      await tx.order.update({
        where: { id: order.id },
        data: { pointsEarned: 0, pointsAwardedAt: new Date() },
      });
      return { awarded: false, points: 0 };
    }

    const account = await getOrCreateLoyaltyAccount(order.userId, tx);
    const previousTier = account.tier;
    const nextLifetime = account.lifetimePoints + earnedPoints;
    const nextBalance = account.pointsBalance + earnedPoints;
    const nextTier = resolveLoyaltyTier(nextLifetime) as LoyaltyTier;

    await tx.loyaltyAccount.update({
      where: { id: account.id },
      data: {
        pointsBalance: nextBalance,
        lifetimePoints: nextLifetime,
        tier: nextTier,
      },
    });

    await tx.loyaltyTransaction.create({
      data: {
        accountId: account.id,
        userId: order.userId,
        orderId: order.id,
        type: LoyaltyTransactionType.EARN,
        pointsDelta: earnedPoints,
        balanceAfter: nextBalance,
        descriptionVi: `Tích +${earnedPoints} điểm từ đơn hàng hoàn thành #${order.orderNumber}`,
        descriptionEn: `Earned +${earnedPoints} pts from completed order #${order.orderNumber}`,
        dedupeKey,
      },
    });

    await tx.order.update({
      where: { id: order.id },
      data: {
        pointsEarned: earnedPoints,
        pointsAwardedAt: new Date(),
      },
    });

    await tx.userNotification.create({
      data: {
        userId: order.userId,
        orderId: order.id,
        titleVi: `Bạn nhận được +${earnedPoints} điểm Maison Rewards!`,
        titleEn: `You earned +${earnedPoints} Maison Rewards points!`,
        bodyVi:
          nextTier !== previousTier
            ? `Chúc mừng bạn đã thăng hạng ${nextTier}! Số dư hiện tại: ${nextBalance} điểm.`
            : `Điểm từ đơn #${order.orderNumber} đã cộng vào tài khoản. Số dư hiện tại: ${nextBalance} điểm.`,
        bodyEn:
          nextTier !== previousTier
            ? `Congratulations on reaching ${nextTier} tier! Current balance: ${nextBalance} pts.`
            : `Points from order #${order.orderNumber} have been credited. Current balance: ${nextBalance} pts.`,
        linkUrl: "/account?tab=rewards",
      },
    });

    return {
      awarded: true,
      points: earnedPoints,
      upgradedTier: nextTier !== previousTier ? (nextTier as LoyaltyTierCode) : null,
    };
  };

  if (txClient) return runner(txClient);
  return prisma.$transaction(runner);
}

/**
 * Refund previously redeemed points when an order is cancelled.
 * Completely idempotent via dedupeKey (`order:${orderId}:REFUND_REDEEMED`).
 */
export async function refundRedeemedPointsInTx(
  tx: Prisma.TransactionClient,
  order: { id: string; orderNumber: string; userId: string | null; pointsRedeemed: number }
) {
  if (!order.userId || order.pointsRedeemed <= 0) return null;

  const dedupeKey = `order:${order.id}:REFUND_REDEEMED`;
  const existing = await tx.loyaltyTransaction.findUnique({ where: { dedupeKey } });
  if (existing) return existing;

  const account = await getOrCreateLoyaltyAccount(order.userId, tx);
  const updated = await tx.loyaltyAccount.update({
    where: { id: account.id },
    data: { pointsBalance: { increment: order.pointsRedeemed } },
  });

  return tx.loyaltyTransaction.create({
    data: {
      accountId: account.id,
      userId: order.userId,
      orderId: order.id,
      type: LoyaltyTransactionType.REFUND,
      pointsDelta: order.pointsRedeemed,
      balanceAfter: updated.pointsBalance,
      descriptionVi: `Hoàn lại +${order.pointsRedeemed} điểm đã sử dụng do hủy đơn #${order.orderNumber}`,
      descriptionEn: `Refunded +${order.pointsRedeemed} redeemed pts from cancelled order #${order.orderNumber}`,
      dedupeKey,
    },
  });
}

/**
 * Claw back earned points when a previously paid & awarded order is refunded.
 * Keeps balance strictly >= 0, adjusts lifetimePoints & tier honestly, and logs an ADJUSTMENT.
 */
export async function clawbackAwardedPointsInTx(
  tx: Prisma.TransactionClient,
  order: {
    id: string;
    orderNumber: string;
    userId: string | null;
    pointsEarned: number;
    pointsAwardedAt: Date | null;
  }
) {
  if (!order.userId || !order.pointsAwardedAt || order.pointsEarned <= 0) return null;

  const dedupeKey = `order:${order.id}:CLAWBACK_REFUND`;
  const existing = await tx.loyaltyTransaction.findUnique({ where: { dedupeKey } });
  if (existing) return existing;

  const account = await getOrCreateLoyaltyAccount(order.userId, tx);
  const deductBalance = Math.min(account.pointsBalance, order.pointsEarned);
  const nextBalance = Math.max(0, account.pointsBalance - deductBalance);
  const nextLifetime = Math.max(0, account.lifetimePoints - order.pointsEarned);
  const nextTier = resolveLoyaltyTier(nextLifetime) as LoyaltyTier;

  await tx.loyaltyAccount.update({
    where: { id: account.id },
    data: {
      pointsBalance: nextBalance,
      lifetimePoints: nextLifetime,
      tier: nextTier,
    },
  });

  return tx.loyaltyTransaction.create({
    data: {
      accountId: account.id,
      userId: order.userId,
      orderId: order.id,
      type: LoyaltyTransactionType.ADJUSTMENT,
      pointsDelta: -deductBalance,
      balanceAfter: nextBalance,
      descriptionVi: `Thu hồi ${deductBalance} điểm do hoàn tiền đơn #${order.orderNumber}`,
      descriptionEn: `Adjusted -${deductBalance} pts due to refund of order #${order.orderNumber}`,
      dedupeKey,
    },
  });
}
