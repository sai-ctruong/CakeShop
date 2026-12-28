import { NextResponse } from "next/server";
import { z } from "zod";
import { CakeShape, CustomCakeStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getCurrentActor } from "@/lib/auth-guards";
import {
  GUEST_CART_COOKIE,
  getOrCreateGuestToken,
  readGuestToken,
} from "@/lib/cart-server";
import {
  evaluateCustomCake,
  type StudioDiameter,
  type StudioShape,
  type StudioTiers,
} from "@/lib/cake-studio-rules";

const designSchema = z.object({
  title: z.string().trim().min(1).max(120).optional(),
  shape: z.enum(["ROUND", "SQUARE", "HEART"]),
  diameterCm: z.union([z.literal(12), z.literal(16), z.literal(20), z.literal(24)]),
  tiers: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  spongeFlavor: z.string().min(1).max(60),
  fillingFlavor: z.string().min(1).max(60),
  creamType: z.string().min(1).max(60),
  creamColorHex: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  borderStyle: z.string().min(1).max(60),
  toppings: z.array(z.string()).max(5).default([]),
  fruits: z.array(z.string()).max(5).default([]),
  flowers: z.array(z.string()).max(4).default([]),
  candles: z.array(z.string()).max(3).default([]),
  inscriptionText: z.string().max(80).default(""),
  inscriptionColorHex: z.string().regex(/^#[0-9A-Fa-f]{6}$/).default("#34241F"),
  decorationStyle: z.string().min(1).max(60),
  referenceImageUrl: z.string().max(400).optional().nullable(),
  notes: z.string().max(500).optional().nullable(),
  requestQuote: z.boolean().optional(),
});

export async function GET() {
  const actor = await getCurrentActor();
  const guestToken = await readGuestToken();

  if (!actor && !guestToken) {
    return NextResponse.json({ designs: [] });
  }

  const designs = await prisma.customCake.findMany({
    where: actor ? { userId: actor.id } : { guestToken: guestToken! },
    orderBy: { updatedAt: "desc" },
    take: 30,
  });

  return NextResponse.json({ designs });
}

export async function POST(request: Request) {
  const actor = await getCurrentActor();
  const guestToken = actor ? null : await getOrCreateGuestToken();

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = designSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const settings = await prisma.storeSettings.findUnique({
    where: { id: "default" },
  });

  const evaluation = evaluateCustomCake(
    {
      ...parsed.data,
      shape: parsed.data.shape as StudioShape,
      diameterCm: parsed.data.diameterCm as StudioDiameter,
      tiers: parsed.data.tiers as StudioTiers,
    },
    {
      depositThresholdVnd: settings?.depositThresholdVnd ?? 1000000,
      depositPercentage: settings?.depositPercentage ?? 50,
    }
  );

  if (!evaluation.valid) {
    return NextResponse.json(
      {
        error: evaluation.issues[0]?.messageEn || "Invalid custom cake configuration",
        issues: evaluation.issues,
      },
      { status: 400 }
    );
  }

  const status =
    parsed.data.requestQuote || evaluation.requiresQuote
      ? CustomCakeStatus.QUOTE_REQUESTED
      : CustomCakeStatus.SAVED;

  const created = await prisma.customCake.create({
    data: {
      userId: actor?.id ?? null,
      guestToken,
      title: parsed.data.title || "Bánh Thiết Kế Riêng",
      shape: parsed.data.shape as CakeShape,
      diameterCm: parsed.data.diameterCm,
      tiers: parsed.data.tiers,
      spongeFlavor: parsed.data.spongeFlavor,
      fillingFlavor: parsed.data.fillingFlavor,
      creamType: parsed.data.creamType,
      creamColorHex: parsed.data.creamColorHex,
      borderStyle: parsed.data.borderStyle,
      toppings: parsed.data.toppings,
      fruits: parsed.data.fruits,
      flowers: parsed.data.flowers,
      candles: parsed.data.candles,
      inscriptionText: parsed.data.inscriptionText.trim() || null,
      inscriptionColorHex: parsed.data.inscriptionColorHex,
      decorationStyle: parsed.data.decorationStyle,
      referenceImageUrl: parsed.data.referenceImageUrl || null,
      notes: parsed.data.notes?.trim() || null,
      estimatedPriceVnd: evaluation.estimatedPriceVnd,
      depositRequiredVnd: evaluation.depositRequiredVnd,
      requiresQuote: evaluation.requiresQuote,
      status,
      configSnapshot: {
        ...parsed.data,
        breakdown: evaluation.breakdown,
        preparationHours: evaluation.preparationHours,
      },
    },
  });

  const res = NextResponse.json(
    { design: created, evaluation },
    { status: 201 }
  );

  if (guestToken) {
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
