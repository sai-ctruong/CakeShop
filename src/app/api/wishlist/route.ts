import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentActor } from "@/lib/auth-guards";

export async function GET() {
  const actor = await getCurrentActor();
  if (!actor) {
    return NextResponse.json({ items: [], productIds: [] });
  }

  const items = await prisma.wishlist.findMany({
    where: { userId: actor.id },
    orderBy: { createdAt: "desc" },
    include: {
      product: {
        include: {
          translations: true,
          images: { orderBy: { sortOrder: "asc" } },
          variants: { where: { isAvailable: true }, orderBy: { sortOrder: "asc" } },
        },
      },
    },
  });

  return NextResponse.json({
    items,
    productIds: items.map((i) => i.productId),
  });
}

const toggleSchema = z.object({
  productId: z.string().min(1),
});

export async function POST(request: Request) {
  const actor = await getCurrentActor();
  if (!actor) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = toggleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "productId is required" }, { status: 400 });
  }

  const existing = await prisma.wishlist.findUnique({
    where: {
      userId_productId: { userId: actor.id, productId: parsed.data.productId },
    },
  });

  if (existing) {
    await prisma.wishlist.delete({ where: { id: existing.id } });
    return NextResponse.json({ favorited: false });
  }

  await prisma.wishlist.create({
    data: { userId: actor.id, productId: parsed.data.productId },
  });
  return NextResponse.json({ favorited: true }, { status: 201 });
}
