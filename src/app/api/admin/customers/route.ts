import { NextResponse } from "next/server";
import { OrderStatus, PaymentStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireRoleApi } from "@/lib/auth-guards";

export async function GET(request: Request) {
  const { errorResponse } = await requireRoleApi(["ADMIN"]);
  if (errorResponse) return errorResponse;

  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") || "").trim();

  const users = await prisma.user.findMany({
    where: {
      role: "CUSTOMER",
      ...(q
        ? {
            OR: [
              { name: { contains: q, mode: "insensitive" } },
              { email: { contains: q, mode: "insensitive" } },
              { phone: { contains: q, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      emailVerified: true,
      createdAt: true,
      loyaltyAccount: {
        select: {
          pointsBalance: true,
          lifetimePoints: true,
          tier: true,
        },
      },
      loyaltyTransactions: {
        orderBy: { createdAt: "desc" },
        take: 10,
        select: {
          id: true,
          type: true,
          pointsDelta: true,
          balanceAfter: true,
          descriptionVi: true,
          descriptionEn: true,
          createdAt: true,
          order: { select: { orderNumber: true } },
        },
      },
      orders: {
        orderBy: { createdAt: "desc" },
        take: 10,
        select: {
          id: true,
          orderNumber: true,
          status: true,
          paymentStatus: true,
          totalVnd: true,
          paidAmountVnd: true,
          pointsEarned: true,
          pointsRedeemed: true,
          createdAt: true,
        },
      },
    },
  });

  const customers = users.map((u) => {
    const totalSpentVnd = u.orders
      .filter((o) => o.paymentStatus === PaymentStatus.PAID && o.status !== OrderStatus.CANCELLED)
      .reduce((s, o) => s + (o.paidAmountVnd || o.totalVnd), 0);

    return {
      id: u.id,
      name: u.name,
      email: u.email,
      phone: u.phone,
      emailVerified: u.emailVerified,
      createdAt: u.createdAt,
      orderCount: u.orders.length,
      totalSpentVnd,
      loyalty: {
        pointsBalance: u.loyaltyAccount?.pointsBalance ?? 0,
        lifetimePoints: u.loyaltyAccount?.lifetimePoints ?? 0,
        tier: u.loyaltyAccount?.tier ?? "MEMBER",
      },
      recentOrders: u.orders,
      loyaltyTransactions: u.loyaltyTransactions,
    };
  });

  return NextResponse.json({ customers });
}
