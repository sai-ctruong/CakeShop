import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { checkRateLimit, getClientIp } from "@/lib/security";
import { getCurrentActor } from "@/lib/auth-guards";

export async function GET(request: Request) {
  const ip = getClientIp(request.headers);
  const limit = checkRateLimit(`track:${ip}`, 30, 10 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many tracking requests. Please wait a moment." },
      { status: 429 }
    );
  }

  const { searchParams } = new URL(request.url);
  const code = (searchParams.get("code") || "").trim().toUpperCase();
  const contact = (searchParams.get("contact") || "").trim().toLowerCase();

  if (!code) {
    return NextResponse.json(
      { error: "Order number or tracking code is required." },
      { status: 400 }
    );
  }

  const actor = await getCurrentActor();

  const order = await prisma.order.findFirst({
    where: {
      OR: [{ orderNumber: code }, { trackingCode: code }],
    },
    include: {
      items: true,
      statusHistory: { orderBy: { createdAt: "asc" } },
      payments: {
        select: {
          id: true,
          provider: true,
          status: true,
          amountVnd: true,
          bankTransferRef: true,
          verifiedAt: true,
          createdAt: true,
        },
      },
      emailOutbox: {
        select: {
          id: true,
          templateType: true,
          status: true,
          sentAt: true,
          createdAt: true,
        },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!order) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }

  // Verify access: either signed-in owner / staff / admin OR matching customer email / phone
  const isAuthorizedActor =
    actor &&
    (actor.role === "ADMIN" ||
      actor.role === "STAFF" ||
      order.userId === actor.id ||
      order.customerEmail.toLowerCase() === actor.email.toLowerCase());

  const cleanPhone = (v: string) => v.replace(/\D/g, "");
  const contactMatches =
    contact.length >= 4 &&
    (order.customerEmail.toLowerCase() === contact ||
      cleanPhone(order.customerPhone) === cleanPhone(contact) ||
      cleanPhone(order.recipientPhone) === cleanPhone(contact));

  if (!isAuthorizedActor && !contactMatches) {
    return NextResponse.json(
      {
        error: "Please enter the email or phone number used for this order.",
        requiresContact: true,
      },
      { status: 403 }
    );
  }

  // Never expose internalNotes to public tracking
  const { internalNotes: _hidden, ...safeOrder } = order;
  void _hidden;
  return NextResponse.json({ order: safeOrder });
}
