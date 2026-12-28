import { NextResponse } from "next/server";
import { z } from "zod";
import { OrderStatus, ReviewStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getCurrentActor } from "@/lib/auth-guards";

const reviewSchema = z.object({
  productId: z.string().min(1),
  rating: z.number().int().min(1).max(5),
  title: z.string().trim().max(120).optional().nullable(),
  content: z.string().trim().min(10).max(1200),
});

export async function POST(request: Request) {
  const actor = await getCurrentActor();
  if (!actor) {
    return NextResponse.json(
      { error: "Please sign in to submit a verified review." },
      { status: 401 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = reviewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid review fields", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  // Strictly enforce verified purchase: customer must have a DELIVERED or COMPLETED order containing this product
  const qualifyingOrder = await prisma.order.findFirst({
    where: {
      userId: actor.id,
      status: { in: [OrderStatus.DELIVERED, OrderStatus.COMPLETED] },
      items: { some: { productId: parsed.data.productId } },
    },
    orderBy: { createdAt: "desc" },
  });

  if (!qualifyingOrder) {
    return NextResponse.json(
      {
        error:
          "Only customers who have purchased and received this cake can submit a verified review.",
      },
      { status: 403 }
    );
  }

  const existing = await prisma.review.findUnique({
    where: {
      productId_userId_orderId: {
        productId: parsed.data.productId,
        userId: actor.id,
        orderId: qualifyingOrder.id,
      },
    },
  });

  if (existing) {
    return NextResponse.json(
      { error: "You have already reviewed this product for your order." },
      { status: 409 }
    );
  }

  const review = await prisma.review.create({
    data: {
      productId: parsed.data.productId,
      userId: actor.id,
      orderId: qualifyingOrder.id,
      rating: parsed.data.rating,
      title: parsed.data.title || null,
      content: parsed.data.content,
      isVerifiedPurchase: true,
      status: ReviewStatus.PENDING,
    },
  });

  return NextResponse.json({ review }, { status: 201 });
}
