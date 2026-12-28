import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentActor } from "@/lib/auth-guards";
import {
  getHydratedCart,
  readGuestToken,
  resolveCart,
} from "@/lib/cart-server";

const updateItemSchema = z.object({
  quantity: z.number().int().min(1).max(20).optional(),
  variantId: z.string().optional(),
  inscriptionText: z.string().max(80).optional().nullable(),
  accessories: z.array(z.string()).max(10).optional(),
  itemNotes: z.string().max(300).optional().nullable(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const actor = await getCurrentActor();
  const guestToken = await readGuestToken();
  const cart = await resolveCart(actor?.id, guestToken);
  if (!cart) {
    return NextResponse.json({ error: "Cart not found" }, { status: 404 });
  }

  const existing = await prisma.cartItem.findFirst({
    where: { id, cartId: cart.id },
  });
  if (!existing) {
    return NextResponse.json({ error: "Cart item not found" }, { status: 404 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = updateItemSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid update fields" }, { status: 400 });
  }

  await prisma.cartItem.update({
    where: { id: existing.id },
    data: {
      ...(parsed.data.quantity !== undefined ? { quantity: parsed.data.quantity } : {}),
      ...(parsed.data.variantId !== undefined ? { variantId: parsed.data.variantId } : {}),
      ...(parsed.data.inscriptionText !== undefined
        ? { inscriptionText: parsed.data.inscriptionText?.trim() || null }
        : {}),
      ...(parsed.data.accessories !== undefined
        ? { accessories: Array.from(new Set(parsed.data.accessories)) }
        : {}),
      ...(parsed.data.itemNotes !== undefined
        ? { itemNotes: parsed.data.itemNotes?.trim() || null }
        : {}),
    },
  });

  const hydrated = await getHydratedCart({
    userId: actor?.id,
    guestToken: actor ? null : guestToken,
    customerEmail: actor?.email,
  });
  return NextResponse.json(hydrated);
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const actor = await getCurrentActor();
  const guestToken = await readGuestToken();
  const cart = await resolveCart(actor?.id, guestToken);
  if (!cart) {
    return NextResponse.json({ error: "Cart not found" }, { status: 404 });
  }

  await prisma.cartItem.deleteMany({
    where: { id, cartId: cart.id },
  });

  const hydrated = await getHydratedCart({
    userId: actor?.id,
    guestToken: actor ? null : guestToken,
    customerEmail: actor?.email,
  });
  return NextResponse.json(hydrated);
}
