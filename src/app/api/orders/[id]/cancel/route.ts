import { NextResponse } from "next/server";
import { z } from "zod";
import { OrderStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getCurrentActor } from "@/lib/auth-guards";
import { CANCELLABLE_BY_CUSTOMER_STATUSES } from "@/lib/constants";
import { OrderDomainError, transitionOrderStatus } from "@/lib/order-service";

const cancelSchema = z.object({
  reason: z.string().trim().min(3).max(300),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const actor = await getCurrentActor();
  if (!actor) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const { id } = await context.params;
  const order = await prisma.order.findUnique({ where: { id } });
  if (!order || order.userId !== actor.id) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  if (
    !CANCELLABLE_BY_CUSTOMER_STATUSES.includes(
      order.status as (typeof CANCELLABLE_BY_CUSTOMER_STATUSES)[number]
    )
  ) {
    return NextResponse.json(
      {
        error:
          "Order is already in production or delivery and can no longer be cancelled online. Please contact our atelier.",
      },
      { status: 409 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    body = { reason: "Customer requested cancellation" };
  }
  const parsed = cancelSchema.safeParse(body);
  const reason = parsed.success ? parsed.data.reason : "Customer requested cancellation";

  try {
    const result = await transitionOrderStatus({
      orderId: order.id,
      toStatus: OrderStatus.CANCELLED,
      actor: { id: actor.id, email: actor.email, role: actor.role },
      cancellationReason: reason,
      note: reason,
    });
    return NextResponse.json({ order: result.order });
  } catch (err) {
    if (err instanceof OrderDomainError) {
      return NextResponse.json({ error: err.messageEn }, { status: err.statusCode });
    }
    return NextResponse.json({ error: "Could not cancel order" }, { status: 500 });
  }
}
