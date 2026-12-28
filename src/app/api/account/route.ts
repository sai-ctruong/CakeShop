import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentActor } from "@/lib/auth-guards";
import { hashPassword, verifyPassword } from "@/lib/security";

export async function GET() {
  const actor = await getCurrentActor();
  if (!actor) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const user = await prisma.user.findUnique({
    where: { id: actor.id },
    select: {
      id: true,
      email: true,
      name: true,
      phone: true,
      role: true,
      preferredLocale: true,
      emailVerified: true,
      createdAt: true,
      addresses: {
        orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
        include: { deliveryZone: true },
      },
      customCakes: {
        orderBy: { updatedAt: "desc" },
        take: 25,
      },
      orders: {
        orderBy: { createdAt: "desc" },
        take: 30,
        include: {
          items: true,
          statusHistory: { orderBy: { createdAt: "desc" } },
          payments: true,
        },
      },
      notifications: {
        orderBy: { createdAt: "desc" },
        take: 30,
      },
      wishlists: {
        orderBy: { createdAt: "desc" },
        include: {
          product: {
            include: {
              translations: true,
              images: { orderBy: { sortOrder: "asc" } },
              variants: { orderBy: { sortOrder: "asc" } },
            },
          },
        },
      },
    },
  });

  return NextResponse.json({ user });
}

const updateAccountSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  phone: z.string().trim().max(20).optional().nullable(),
  preferredLocale: z.enum(["vi", "en"]).optional(),
  currentPassword: z.string().optional(),
  newPassword: z.string().min(8).max(128).optional(),
});

export async function PATCH(request: Request) {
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

  const parsed = updateAccountSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const data: Record<string, unknown> = {};
  if (parsed.data.name) data.name = parsed.data.name;
  if (parsed.data.phone !== undefined) data.phone = parsed.data.phone || null;
  if (parsed.data.preferredLocale) data.preferredLocale = parsed.data.preferredLocale;

  if (parsed.data.newPassword) {
    if (!parsed.data.currentPassword) {
      return NextResponse.json(
        { error: "Current password is required to set a new password." },
        { status: 400 }
      );
    }
    const existing = await prisma.user.findUnique({
      where: { id: actor.id },
      select: { passwordHash: true },
    });
    if (
      !existing?.passwordHash ||
      !(await verifyPassword(parsed.data.currentPassword, existing.passwordHash))
    ) {
      return NextResponse.json(
        { error: "Current password is incorrect." },
        { status: 400 }
      );
    }
    data.passwordHash = await hashPassword(parsed.data.newPassword);
    data.sessionVersion = { increment: 1 };
  }

  const updated = await prisma.user.update({
    where: { id: actor.id },
    data,
    select: {
      id: true,
      email: true,
      name: true,
      phone: true,
      role: true,
      preferredLocale: true,
      emailVerified: true,
    },
  });

  return NextResponse.json({ user: updated });
}
