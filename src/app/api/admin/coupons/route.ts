import { NextResponse } from "next/server";
import { z } from "zod";
import { CouponDiscountType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { recordAuditLog, requireRoleApi } from "@/lib/auth-guards";

export async function GET() {
  const { errorResponse } = await requireRoleApi(["ADMIN"]);
  if (errorResponse) return errorResponse;

  const coupons = await prisma.coupon.findMany({
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { redemptions: true } } },
  });
  return NextResponse.json({ coupons });
}

const createCouponSchema = z.object({
  code: z.string().trim().min(3).max(40),
  descriptionVi: z.string().trim().min(3).max(200),
  descriptionEn: z.string().trim().min(3).max(200),
  discountType: z.nativeEnum(CouponDiscountType),
  discountValue: z.number().int().positive(),
  minOrderVnd: z.number().int().min(0).default(0),
  maxDiscountVnd: z.number().int().positive().nullable().optional(),
  startsAt: z.string(),
  endsAt: z.string(),
  usageLimit: z.number().int().positive().nullable().optional(),
  perUserLimit: z.number().int().positive().nullable().optional(),
  isActive: z.boolean().default(true),
});

export async function POST(request: Request) {
  const { actor, errorResponse } = await requireRoleApi(["ADMIN"]);
  if (errorResponse || !actor) return errorResponse!;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = createCouponSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid coupon fields", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const coupon = await prisma.coupon.create({
    data: {
      code: d.code.toUpperCase(),
      descriptionVi: d.descriptionVi,
      descriptionEn: d.descriptionEn,
      discountType: d.discountType,
      discountValue: d.discountValue,
      minOrderVnd: d.minOrderVnd,
      maxDiscountVnd: d.maxDiscountVnd ?? null,
      startsAt: new Date(d.startsAt),
      endsAt: new Date(d.endsAt),
      usageLimit: d.usageLimit ?? null,
      perUserLimit: d.perUserLimit ?? null,
      isActive: d.isActive,
    },
  });

  await recordAuditLog({
    actor,
    action: "COUPON_CREATED",
    entityType: "Coupon",
    entityId: coupon.id,
    metadata: { code: coupon.code },
  });

  return NextResponse.json({ coupon }, { status: 201 });
}

const toggleCouponSchema = z.object({
  id: z.string().min(1),
  isActive: z.boolean(),
});

export async function PATCH(request: Request) {
  const { actor, errorResponse } = await requireRoleApi(["ADMIN"]);
  if (errorResponse || !actor) return errorResponse!;

  const body = await request.json().catch(() => null);
  const parsed = toggleCouponSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }

  const coupon = await prisma.coupon.update({
    where: { id: parsed.data.id },
    data: { isActive: parsed.data.isActive },
  });

  await recordAuditLog({
    actor,
    action: parsed.data.isActive ? "COUPON_ENABLED" : "COUPON_DISABLED",
    entityType: "Coupon",
    entityId: coupon.id,
  });

  return NextResponse.json({ coupon });
}
