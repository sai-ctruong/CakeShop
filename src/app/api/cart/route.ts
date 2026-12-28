import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentActor } from "@/lib/auth-guards";
import {
  GUEST_CART_COOKIE,
  getHydratedCart,
  getOrCreateGuestToken,
  readGuestToken,
  resolveCart,
} from "@/lib/cart-server";

export async function GET() {
  const actor = await getCurrentActor();
  const guestToken = await readGuestToken();
  const cart = await getHydratedCart({
    userId: actor?.id,
    guestToken,
    customerEmail: actor?.email,
  });

  const res = NextResponse.json(cart);
  // Clear guest cookie after successful merge into authenticated user cart
  if (actor && guestToken) {
    res.cookies.delete(GUEST_CART_COOKIE);
  }
  return res;
}

const addItemSchema = z.object({
  productId: z.string().optional(),
  variantId: z.string().optional(),
  customCakeId: z.string().optional(),
  quantity: z.number().int().min(1).max(20).default(1),
  inscriptionText: z.string().max(80).optional().nullable(),
  accessories: z.array(z.string()).max(10).default([]),
  itemNotes: z.string().max(300).optional().nullable(),
});

export async function POST(request: Request) {
  const actor = await getCurrentActor();
  const guestToken = actor ? await readGuestToken() : await getOrCreateGuestToken();

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = addItemSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid cart item", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  if (!parsed.data.productId && !parsed.data.customCakeId) {
    return NextResponse.json(
      { error: "Either productId or customCakeId is required." },
      { status: 400 }
    );
  }

  const cart = await resolveCart(actor?.id, guestToken);
  if (!cart) {
    return NextResponse.json({ error: "Could not initialize cart" }, { status: 500 });
  }

  if (parsed.data.customCakeId) {
    const design = await prisma.customCake.findUnique({
      where: { id: parsed.data.customCakeId },
    });
    if (!design) {
      return NextResponse.json({ error: "Custom cake design not found" }, { status: 404 });
    }
    if (design.requiresQuote && !design.quotedPriceVnd) {
      return NextResponse.json(
        { error: "This custom design requires chef quoting before direct checkout." },
        { status: 400 }
      );
    }

    await prisma.cartItem.create({
      data: {
        cartId: cart.id,
        customCakeId: design.id,
        quantity: parsed.data.quantity,
        inscriptionText: parsed.data.inscriptionText ?? design.inscriptionText,
        accessories: parsed.data.accessories,
        itemNotes: parsed.data.itemNotes ?? design.notes,
      },
    });
  } else if (parsed.data.productId) {
    const product = await prisma.product.findUnique({
      where: { id: parsed.data.productId },
      include: { variants: { where: { isAvailable: true }, orderBy: { sortOrder: "asc" } } },
    });
    if (!product || !product.isAvailable) {
      return NextResponse.json(
        { error: "Product is unavailable." },
        { status: 404 }
      );
    }

    const chosenVariant = parsed.data.variantId
      ? product.variants.find((v) => v.id === parsed.data.variantId)
      : product.variants[0];

    const normalizedInscription = (parsed.data.inscriptionText ?? "").trim() || null;
    const sortedAccessories = Array.from(new Set(parsed.data.accessories)).sort();

    // Check if an identical line already exists to increment cleanly
    const existingItems = await prisma.cartItem.findMany({
      where: {
        cartId: cart.id,
        productId: product.id,
        variantId: chosenVariant?.id ?? null,
      },
    });

    const match = existingItems.find((it) => {
      const itAcc = Array.isArray(it.accessories)
        ? [...it.accessories].map(String).sort().join(",")
        : "";
      return (
        (it.inscriptionText ?? null) === normalizedInscription &&
        itAcc === sortedAccessories.join(",")
      );
    });

    if (match) {
      await prisma.cartItem.update({
        where: { id: match.id },
        data: { quantity: Math.min(20, match.quantity + parsed.data.quantity) },
      });
    } else {
      await prisma.cartItem.create({
        data: {
          cartId: cart.id,
          productId: product.id,
          variantId: chosenVariant?.id ?? null,
          quantity: parsed.data.quantity,
          inscriptionText: normalizedInscription,
          accessories: sortedAccessories,
          itemNotes: parsed.data.itemNotes?.trim() || null,
        },
      });
    }
  }

  const hydrated = await getHydratedCart({
    userId: actor?.id,
    guestToken: actor ? null : guestToken,
    customerEmail: actor?.email,
  });

  const res = NextResponse.json(hydrated, { status: 201 });
  if (!actor && guestToken) {
    res.cookies.set(GUEST_CART_COOKIE, guestToken, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
  }
  return res;
}

const couponSchema = z.object({
  couponCode: z.string().trim().max(40).nullable(),
});

export async function PATCH(request: Request) {
  const actor = await getCurrentActor();
  const guestToken = await readGuestToken();
  const cart = await resolveCart(actor?.id, guestToken);
  if (!cart) {
    return NextResponse.json({ error: "Cart not found" }, { status: 404 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = couponSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid coupon code" }, { status: 400 });
  }

  const code = parsed.data.couponCode
    ? parsed.data.couponCode.toUpperCase()
    : null;

  if (code) {
    const coupon = await prisma.coupon.findUnique({ where: { code } });
    if (!coupon || !coupon.isActive) {
      return NextResponse.json(
        { error: "Voucher code does not exist or is inactive." },
        { status: 404 }
      );
    }
  }

  await prisma.cart.update({
    where: { id: cart.id },
    data: { couponCode: code },
  });

  const hydrated = await getHydratedCart({
    userId: actor?.id,
    guestToken: actor ? null : guestToken,
    customerEmail: actor?.email,
  });

  return NextResponse.json(hydrated);
}
