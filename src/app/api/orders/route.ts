import { NextResponse } from "next/server";
import { z } from "zod";
import { DeliveryMethod, Locale, PaymentMethod } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getCurrentActor } from "@/lib/auth-guards";
import { readGuestToken } from "@/lib/cart-server";
import { createOrderFromCart, OrderDomainError } from "@/lib/order-service";
import { checkRateLimit, getClientIp } from "@/lib/security";

const checkoutSchema = z.object({
  idempotencyKey: z.string().min(8).max(120).optional(),
  locale: z.enum(["vi", "en"]).default("vi"),
  customerName: z.string().trim().min(2).max(100),
  customerEmail: z.string().trim().email().max(160),
  customerPhone: z.string().trim().min(8).max(20),
  recipientName: z.string().trim().max(100).optional().nullable(),
  recipientPhone: z.string().trim().max(20).optional().nullable(),
  deliveryMethod: z.enum(["DELIVERY", "PICKUP"]),
  deliveryZoneId: z.string().optional().nullable(),
  deliveryAddress: z.string().max(300).optional().nullable(),
  deliveryDistrict: z.string().max(120).optional().nullable(),
  deliveryDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  deliverySlotId: z.string().min(1),
  deliveryNotes: z.string().max(500).optional().nullable(),
  allergyNotes: z.string().max(400).optional().nullable(),
  paymentMethod: z.enum(["COD", "BANK_TRANSFER"]),
  couponCode: z.string().max(40).optional().nullable(),
  pointsToRedeem: z.number().int().min(0).max(100000).optional().default(0),
});

export async function GET() {
  const actor = await getCurrentActor();
  if (!actor) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }
  const orders = await prisma.order.findMany({
    where: { userId: actor.id },
    orderBy: { createdAt: "desc" },
    include: {
      items: true,
      payments: true,
      statusHistory: { orderBy: { createdAt: "desc" } },
    },
  });
  return NextResponse.json({ orders });
}

export async function POST(request: Request) {
  const ip = getClientIp(request.headers);
  const limit = checkRateLimit(`checkout:${ip}`, 20, 10 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many checkout requests. Please wait a moment." },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = checkoutSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please check all required checkout fields.", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const actor = await getCurrentActor();
  const guestToken = await readGuestToken();
  const idempotencyKey =
    request.headers.get("x-idempotency-key") || parsed.data.idempotencyKey || null;

  try {
    const result = await createOrderFromCart({
      idempotencyKey,
      userId: actor?.id ?? null,
      guestToken,
      locale: parsed.data.locale as Locale,
      customerName: parsed.data.customerName,
      customerEmail: parsed.data.customerEmail,
      customerPhone: parsed.data.customerPhone,
      recipientName: parsed.data.recipientName ?? parsed.data.customerName,
      recipientPhone: parsed.data.recipientPhone ?? parsed.data.customerPhone,
      deliveryMethod: parsed.data.deliveryMethod as DeliveryMethod,
      deliveryZoneId: parsed.data.deliveryZoneId ?? null,
      deliveryAddress: parsed.data.deliveryAddress ?? null,
      deliveryDistrict: parsed.data.deliveryDistrict ?? null,
      deliveryDate: parsed.data.deliveryDate,
      deliverySlotId: parsed.data.deliverySlotId,
      deliveryNotes: parsed.data.deliveryNotes ?? null,
      allergyNotes: parsed.data.allergyNotes ?? null,
      paymentMethod: parsed.data.paymentMethod as PaymentMethod,
      couponCode: parsed.data.couponCode ?? null,
      pointsToRedeem: parsed.data.pointsToRedeem ?? 0,
    });

    const settings = await prisma.storeSettings.findUnique({
      where: { id: "default" },
    });

    let paymentAction: Record<string, unknown> = { mode: result.order.paymentMethod };
    if (result.order.paymentMethod === PaymentMethod.BANK_TRANSFER && settings) {
      paymentAction = {
        mode: "BANK_TRANSFER",
        bankName: settings.bankName,
        accountNumber: settings.bankAccountNumber,
        accountHolder: settings.bankAccountHolder,
        transferContent: `${settings.bankTransferPrefix} ${result.order.orderNumber}`,
        amountVnd: result.order.totalVnd,
      };
    }

    return NextResponse.json(
      {
        order: result.order,
        deduplicated: result.deduplicated,
        emailDispatched: result.emailDispatched ?? false,
        paymentAction,
      },
      { status: result.deduplicated ? 200 : 201 }
    );
  } catch (err) {
    if (err instanceof OrderDomainError) {
      return NextResponse.json(
        {
          code: err.code,
          error: parsed.data.locale === "vi" ? err.messageVi : err.messageEn,
        },
        { status: err.statusCode }
      );
    }
    console.error("[checkout] unexpected error:", err);
    return NextResponse.json(
      { error: "Unable to create order at this time." },
      { status: 500 }
    );
  }
}
