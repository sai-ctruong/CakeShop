import { NextResponse } from "next/server";
import { z } from "zod";
import { ReviewStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { recordAuditLog, requireRoleApi } from "@/lib/auth-guards";

export async function GET() {
  const { errorResponse } = await requireRoleApi(["ADMIN", "STAFF"]);
  if (errorResponse) return errorResponse;

  const reviews = await prisma.review.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    include: {
      user: { select: { name: true, email: true } },
      product: { include: { translations: true } },
      order: { select: { orderNumber: true } },
    },
  });

  return NextResponse.json({ reviews });
}

const moderateSchema = z.object({
  id: z.string().min(1),
  status: z.nativeEnum(ReviewStatus),
});

export async function PATCH(request: Request) {
  const { actor, errorResponse } = await requireRoleApi(["ADMIN"]);
  if (errorResponse || !actor) return errorResponse!;

  const body = await request.json().catch(() => null);
  const parsed = moderateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }

  const review = await prisma.review.update({
    where: { id: parsed.data.id },
    data: {
      status: parsed.data.status,
      moderatedById: actor.id,
      moderatedAt: new Date(),
    },
  });

  await recordAuditLog({
    actor,
    action: `REVIEW_${parsed.data.status}`,
    entityType: "Review",
    entityId: review.id,
  });

  return NextResponse.json({ review });
}
