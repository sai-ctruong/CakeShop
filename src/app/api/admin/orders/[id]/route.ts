import { NextResponse } from "next/server";
import { z } from "zod";
import { EmailTemplateType, OrderStatus, PaymentStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { recordAuditLog, requireRoleApi } from "@/lib/auth-guards";
import {
  buildOrderEmailData,
  OrderDomainError,
  transitionOrderStatus,
} from "@/lib/order-service";
import {
  awardOrderPointsIfEligible,
  clawbackAwardedPointsInTx,
} from "@/lib/loyalty";
import { renderOrderLifecycleEmail } from "@/lib/email-templates";
import { queueAndDispatchEmail } from "@/lib/email-outbox";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { errorResponse } = await requireRoleApi(["ADMIN"]);
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      items: true,
      payments: { include: { events: { orderBy: { processedAt: "desc" } } } },
      statusHistory: {
        orderBy: { createdAt: "desc" },
        include: { changedBy: { select: { name: true, email: true, role: true } } },
      },
      emailOutbox: { orderBy: { createdAt: "desc" } },
      deliveryZone: true,
      deliverySlot: true,
    },
  });

  if (!order) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  return NextResponse.json({ order });
}

const patchOrderSchema = z.object({
  action: z.enum([
    "UPDATE_STATUS",
    "UPDATE_PAYMENT",
    "UPDATE_NOTES",
    "RESEND_EMAIL",
  ]),
  toStatus: z.nativeEnum(OrderStatus).optional(),
  paymentStatus: z.nativeEnum(PaymentStatus).optional(),
  paidAmountVnd: z.number().int().min(0).optional(),
  note: z.string().max(500).optional().nullable(),
  internalNotes: z.string().max(1500).optional().nullable(),
  emailTemplate: z
    .enum(["ORDER_RECEIVED", "ORDER_CONFIRMED"])
    .optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { actor, errorResponse } = await requireRoleApi(["ADMIN"]);
  if (errorResponse || !actor) return errorResponse!;

  const { id } = await context.params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = patchOrderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid payload", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  if (parsed.data.action === "UPDATE_STATUS") {
    if (!parsed.data.toStatus) {
      return NextResponse.json({ error: "toStatus is required" }, { status: 400 });
    }
    try {
      const result = await transitionOrderStatus({
        orderId: id,
        toStatus: parsed.data.toStatus,
        actor: { id: actor.id, email: actor.email, role: actor.role },
        note: parsed.data.note ?? null,
        cancellationReason:
          parsed.data.toStatus === OrderStatus.CANCELLED
            ? parsed.data.note ?? "Đã hủy bởi cửa hàng"
            : null,
      });
      return NextResponse.json(result);
    } catch (err) {
      if (err instanceof OrderDomainError) {
        return NextResponse.json({ error: err.messageEn }, { status: err.statusCode });
      }
      return NextResponse.json({ error: "Status update failed" }, { status: 500 });
    }
  }

  if (parsed.data.action === "UPDATE_PAYMENT") {
    if (!parsed.data.paymentStatus) {
      return NextResponse.json({ error: "paymentStatus is required" }, { status: 400 });
    }

    const order = await prisma.order.findUnique({
      where: { id },
      include: { payments: { orderBy: { createdAt: "desc" } }, items: true },
    });
    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    const paidAmountVnd =
      parsed.data.paidAmountVnd ??
      (parsed.data.paymentStatus === PaymentStatus.PAID
        ? order.totalVnd
        : parsed.data.paymentStatus === PaymentStatus.PARTIALLY_PAID
        ? order.depositRequiredVnd || Math.round(order.totalVnd / 2)
        : 0);

    const { updated, loyaltyResult } = await prisma.$transaction(async (tx) => {
      if (order.payments[0]) {
        await tx.payment.update({
          where: { id: order.payments[0].id },
          data: {
            status: parsed.data.paymentStatus!,
            verifiedById: actor.id,
            verifiedAt: new Date(),
          },
        });
      }
      await tx.order.update({
        where: { id: order.id },
        data: {
          paymentStatus: parsed.data.paymentStatus!,
          paidAmountVnd,
        },
      });

      let loyaltyAwarded: { awarded: boolean; points: number; upgradedTier?: string | null } = {
        awarded: false,
        points: 0,
      };

      // If order is already COMPLETED and payment just became PAID -> award points atomically!
      if (parsed.data.paymentStatus === PaymentStatus.PAID) {
        loyaltyAwarded = await awardOrderPointsIfEligible(order.id, tx);
      }

      // If a previously awarded order is REFUNDED -> claw back points transparently
      if (parsed.data.paymentStatus === PaymentStatus.REFUNDED) {
        await clawbackAwardedPointsInTx(tx, {
          id: order.id,
          orderNumber: order.orderNumber,
          userId: order.userId,
          pointsEarned: order.pointsEarned,
          pointsAwardedAt: order.pointsAwardedAt,
        });
      }

      const fresh = await tx.order.findUniqueOrThrow({
        where: { id: order.id },
        include: { items: true, payments: true },
      });

      return { updated: fresh, loyaltyResult: loyaltyAwarded };
    });

    await recordAuditLog({
      actor,
      action: `PAYMENT_VERIFIED_${parsed.data.paymentStatus}`,
      entityType: "Order",
      entityId: order.id,
      metadata: {
        paidAmountVnd,
        note: parsed.data.note,
        pointsAwarded: loyaltyResult.points,
      },
    });

    return NextResponse.json({ order: updated, loyaltyResult });
  }

  if (parsed.data.action === "UPDATE_NOTES") {
    const updated = await prisma.order.update({
      where: { id },
      data: { internalNotes: parsed.data.internalNotes ?? null },
    });
    await recordAuditLog({
      actor,
      action: "ORDER_INTERNAL_NOTES_UPDATED",
      entityType: "Order",
      entityId: id,
    });
    return NextResponse.json({ order: updated });
  }

  if (parsed.data.action === "RESEND_EMAIL") {
    const order = await prisma.order.findUnique({
      where: { id },
      include: { items: true },
    });
    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }
    const tpl = parsed.data.emailTemplate || "ORDER_CONFIRMED";
    const rendered = renderOrderLifecycleEmail(tpl, buildOrderEmailData(order));
    const mail = await queueAndDispatchEmail({
      toEmail: order.customerEmail,
      locale: order.locale,
      templateType: tpl as EmailTemplateType,
      subject: rendered.subject,
      htmlBody: rendered.htmlBody,
      textBody: rendered.textBody,
      orderId: order.id,
      userId: order.userId,
    });
    return NextResponse.json({ emailDispatched: mail.sentImmediately, error: mail.error });
  }

  return NextResponse.json({ error: "Unsupported action" }, { status: 400 });
}
