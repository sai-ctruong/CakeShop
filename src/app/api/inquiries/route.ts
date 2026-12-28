import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentActor } from "@/lib/auth-guards";
import { checkRateLimit, getClientIp } from "@/lib/security";

const inquirySchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(160),
  phone: z.string().trim().max(20).optional().nullable(),
  orderNumber: z.string().trim().max(60).optional().nullable(),
  subject: z.string().trim().min(3).max(140),
  message: z.string().trim().min(10).max(2000),
});

export async function POST(request: Request) {
  const ip = getClientIp(request.headers);
  const limit = checkRateLimit(`inquiry:${ip}`, 8, 15 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json({ error: "Too many messages. Please wait." }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = inquirySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please fill in all required fields.", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const actor = await getCurrentActor();
  const inquiry = await prisma.supportInquiry.create({
    data: {
      userId: actor?.id ?? null,
      name: parsed.data.name,
      email: parsed.data.email.toLowerCase(),
      phone: parsed.data.phone || null,
      orderNumber: parsed.data.orderNumber || null,
      subject: parsed.data.subject,
      message: parsed.data.message,
    },
  });

  return NextResponse.json({ inquiry }, { status: 201 });
}
