import { NextResponse } from "next/server";
import { OrderStatus, PaymentStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireRoleApi } from "@/lib/auth-guards";
import { addDaysToYmd, getVietnamClock } from "@/lib/timezone";

export async function GET() {
  const { errorResponse } = await requireRoleApi(["ADMIN"]);
  if (errorResponse) return errorResponse;

  const today = getVietnamClock().dateStr;
  const past14Dates: string[] = [];
  for (let i = 13; i >= 0; i--) {
    past14Dates.push(addDaysToYmd(today, -i));
  }

  const [
    totalOrders,
    pendingConfirmation,
    totalCustomers,
    paidOrders,
    recentOrders,
    topItems,
    loyaltySummary,
  ] = await Promise.all([
    prisma.order.count(),
    prisma.order.count({ where: { status: OrderStatus.PENDING_CONFIRMATION } }),
    prisma.user.count({ where: { role: "CUSTOMER" } }),
    prisma.order.findMany({
      where: {
        paymentStatus: PaymentStatus.PAID,
        status: { not: OrderStatus.CANCELLED },
      },
      select: {
        paidAmountVnd: true,
        totalVnd: true,
        createdAt: true,
      },
    }),
    prisma.order.findMany({
      orderBy: { createdAt: "desc" },
      take: 8,
      include: { items: { select: { titleSnapshotVi: true, quantity: true } } },
    }),
    prisma.orderItem.groupBy({
      by: ["productId", "titleSnapshotVi", "titleSnapshotEn"],
      where: { order: { status: { not: OrderStatus.CANCELLED } } },
      _sum: { quantity: true, totalPriceVnd: true },
      orderBy: { _sum: { quantity: "desc" } },
      take: 6,
    }),
    prisma.loyaltyAccount.aggregate({
      _sum: { pointsBalance: true, lifetimePoints: true },
      _count: { _all: true },
    }),
  ]);

  const paidRevenueVnd = paidOrders.reduce(
    (sum, o) => sum + (o.paidAmountVnd > 0 ? o.paidAmountVnd : o.totalVnd),
    0
  );

  const vnDateFmt = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });

  const revenueByDate = new Map<string, number>();
  for (const d of past14Dates) revenueByDate.set(d, 0);
  for (const o of paidOrders) {
    const dayKey = vnDateFmt.format(o.createdAt);
    if (revenueByDate.has(dayKey)) {
      const amt = o.paidAmountVnd > 0 ? o.paidAmountVnd : o.totalVnd;
      revenueByDate.set(dayKey, (revenueByDate.get(dayKey) ?? 0) + amt);
    }
  }

  return NextResponse.json({
    today,
    kpis: {
      totalOrders,
      pendingConfirmation,
      paidRevenueVnd,
      totalCustomers,
      activeLoyaltyPoints: loyaltySummary._sum.pointsBalance ?? 0,
      loyaltyMembersCount: loyaltySummary._count._all,
    },
    revenueSeries: past14Dates.map((date) => ({
      date,
      revenueVnd: revenueByDate.get(date) ?? 0,
    })),
    topProducts: topItems.map((t) => ({
      productId: t.productId,
      titleVi: t.titleSnapshotVi,
      titleEn: t.titleSnapshotEn,
      quantity: t._sum.quantity ?? 0,
      revenueVnd: t._sum.totalPriceVnd ?? 0,
    })),
    recentOrders,
  });
}
