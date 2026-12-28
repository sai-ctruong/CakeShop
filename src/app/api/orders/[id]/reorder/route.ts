import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentActor } from "@/lib/auth-guards";
import { getHydratedCart, resolveCart } from "@/lib/cart-server";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const actor = await getCurrentActor();
  if (!actor) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const { id } = await context.params;
  const order = await prisma.order.findUnique({
    where: { id },
    include: { items: true },
  });
  if (!order || order.userId !== actor.id) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  const cart = await resolveCart(actor.id, null);
  if (!cart) {
    return NextResponse.json({ error: "Unable to initialize cart" }, { status: 500 });
  }

  let added = 0;
  for (const item of order.items) {
    const accList = Array.isArray(item.accessoriesSnapshot)
      ? (item.accessoriesSnapshot as Array<{ code?: string }>)
          .map((a) => a?.code)
          .filter((c): c is string => Boolean(c))
      : [];

    if (item.productId) {
      const product = await prisma.product.findUnique({
        where: { id: item.productId },
      });
      if (!product || !product.isAvailable) continue;
      await prisma.cartItem.create({
        data: {
          cartId: cart.id,
          productId: item.productId,
          variantId: item.variantId,
          quantity: item.quantity,
          inscriptionText: item.inscriptionText,
          accessories: accList,
        },
      });
      added += 1;
    } else if (item.customCakeId) {
      const custom = await prisma.customCake.findUnique({
        where: { id: item.customCakeId },
      });
      if (!custom) continue;
      await prisma.cartItem.create({
        data: {
          cartId: cart.id,
          customCakeId: custom.id,
          quantity: item.quantity,
          inscriptionText: item.inscriptionText,
          accessories: accList,
        },
      });
      added += 1;
    }
  }

  const hydrated = await getHydratedCart({
    userId: actor.id,
    customerEmail: actor.email,
  });

  return NextResponse.json({ added, cart: hydrated });
}
