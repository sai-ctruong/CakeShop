import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentActor } from "@/lib/auth-guards";

const addressSchema = z.object({
  label: z.string().trim().min(1).max(60),
  recipientName: z.string().trim().min(2).max(100),
  recipientPhone: z.string().trim().min(8).max(20),
  streetAddress: z.string().trim().min(5).max(240),
  ward: z.string().trim().max(80).optional().nullable(),
  district: z.string().trim().min(2).max(80),
  city: z.string().trim().max(80).optional(),
  deliveryZoneId: z.string().optional().nullable(),
  notes: z.string().trim().max(240).optional().nullable(),
  isDefault: z.boolean().optional(),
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

  const parsed = addressSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid address", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const address = await prisma.$transaction(async (tx) => {
    if (parsed.data.isDefault) {
      await tx.address.updateMany({
        where: { userId: actor.id },
        data: { isDefault: false },
      });
    }
    return tx.address.create({
      data: {
        userId: actor.id,
        label: parsed.data.label,
        recipientName: parsed.data.recipientName,
        recipientPhone: parsed.data.recipientPhone,
        streetAddress: parsed.data.streetAddress,
        ward: parsed.data.ward || null,
        district: parsed.data.district,
        city: parsed.data.city || "TP. Hồ Chí Minh",
        deliveryZoneId: parsed.data.deliveryZoneId || null,
        notes: parsed.data.notes || null,
        isDefault: Boolean(parsed.data.isDefault),
      },
      include: { deliveryZone: true },
    });
  });

  return NextResponse.json({ address }, { status: 201 });
}
