import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentActor } from "@/lib/auth-guards";
import { buildLoyaltyProgress, getOrCreateLoyaltyAccount } from "@/lib/loyalty";

export async function GET() {
  const actor = await getCurrentActor();
  if (!actor) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const account = await getOrCreateLoyaltyAccount(actor.id);
  const transactions = await prisma.loyaltyTransaction.findMany({
    where: { userId: actor.id },
    orderBy: { createdAt: "desc" },
    take: 50,
    include: {
      order: {
        select: {
          id: true,
          orderNumber: true,
          status: true,
          totalVnd: true,
          createdAt: true,
        },
      },
    },
  });

  const progress = buildLoyaltyProgress(account.pointsBalance, account.lifetimePoints);

  return NextResponse.json({
    account: {
      id: account.id,
      ...progress,
    },
    transactions,
  });
}
