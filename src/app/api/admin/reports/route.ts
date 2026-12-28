import { NextResponse } from "next/server";
import { OrderStatus, PaymentStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireRoleApi } from "@/lib/auth-guards";
import { addDaysToYmd, getVietnamClock } from "@/lib/timezone";

export async function GET(request: Request) {
  const { errorResponse } = await requireRoleApi(["ADMIN"]);
  if (errorResponse) return errorResponse;

  const { searchParams } = new URL(request.url);
  const today = getVietnamClock().dateStr;
  const from = searchParams.get("from") || addDaysToYmd(today, -29);
  const to = searchParams.get("to") || today;
  const groupBy = searchParams.get("groupBy") === "month" ? "month" : "day";

  const fromDate = new Date(`${from}T00:00:00+07:00`);
  const toDate = new Date(`${to}T23:59:59+07:00`);

  const [ordersInRange, topItems, tierCounts, loyaltyTxAgg] = await Promise.all([
    prisma.order.findMany({
      where: {
        createdAt: { gte: fromDate, lte: toDate },
        status: { not: OrderStatus.CANCELLED },
      },
      select: {
        totalVnd: true,
        paidAmountVnd: true,
        paymentStatus: true,
        discountVnd: true,
        pointsDiscountVnd: true,
        pointsEarned: true,
        createdAt: true,
      },
      orderBy: { createdAt: "asc" },
    }),
    prisma.orderItem.groupBy({
      by: ["titleSnapshotVi", "titleSnapshotEn"],
      where: {
        order: {
          createdAt: { gte: fromDate, lte: toDate },
          status: { not: OrderStatus.CANCELLED },
        },
      },
      _sum: { quantity: true, totalPriceVnd: true },
      orderBy: { _sum: { quantity: "desc" } },
      take: 8,
    }),
    prisma.loyaltyAccount.groupBy({
      by: ["tier"],
      _count: { _all: true },
      _sum: { pointsBalance: true, lifetimePoints: true },
    }),
    prisma.loyaltyTransaction.groupBy({
      by: ["type"],
      where: { createdAt: { gte: fromDate, lte: toDate } },
      _sum: { pointsDelta: true },
      _count: { _all: true },
    }),
  ]);

  const vnDayFmt = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });

  const seriesMap = new Map<string, { orders: number; paidRevenueVnd: number }>();
  let totalPaidRevenueVnd = 0;
  let totalPaidOrders = 0;

  for (const o of ordersInRange) {
    const dayStr = vnDayFmt.format(o.createdAt);
    const key = groupBy === "month" ? dayStr.slice(0, 7) : dayStr;
    const cur = seriesMap.get(key) ?? { orders: 0, paidRevenueVnd: 0 };
    cur.orders += 1;
    if (o.paymentStatus === PaymentStatus.PAID) {
      const paid = o.paidAmountVnd > 0 ? o.paidAmountVnd : o.totalVnd;
      cur.paidRevenueVnd += paid;
      totalPaidRevenueVnd += paid;
      totalPaidOrders += 1;
    }
    seriesMap.set(key, cur);
  }

  const revenueSeries = Array.from(seriesMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([label, val]) => ({ label, ...val }));

  const tiers = {
    MEMBER: { count: 0, pointsBalance: 0, lifetimePoints: 0 },
    SILVER: { count: 0, pointsBalance: 0, lifetimePoints: 0 },
    GOLD: { count: 0, pointsBalance: 0, lifetimePoints: 0 },
  };
  for (const row of tierCounts) {
    tiers[row.tier] = {
      count: row._count._all,
      pointsBalance: row._sum.pointsBalance ?? 0,
      lifetimePoints: row._sum.lifetimePoints ?? 0,
    };
  }

  const loyaltyFlow = {
    earnedPoints: 0,
    redeemedPoints: 0,
    refundedPoints: 0,
  };
  for (const row of loyaltyTxAgg) {
    if (row.type === "EARN") loyaltyFlow.earnedPoints = row._sum.pointsDelta ?? 0;
    if (row.type === "REDEEM")
      loyaltyFlow.redeemedPoints = Math.abs(row._sum.pointsDelta ?? 0);
    if (row.type === "REFUND") loyaltyFlow.refundedPoints = row._sum.pointsDelta ?? 0;
  }

  return NextResponse.json({
    from,
    to,
    groupBy,
    summary: {
      totalOrders: ordersInRange.length,
      totalPaidOrders,
      totalPaidRevenueVnd,
    },
    revenueSeries,
    topProducts: topItems.map((i) => ({
      titleVi: i.titleSnapshotVi,
      titleEn: i.titleSnapshotEn,
      quantity: i._sum.quantity ?? 0,
      revenueVnd: i._sum.totalPriceVnd ?? 0,
    })),
    tiers,
    loyaltyFlow,
  });
}
