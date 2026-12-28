import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { hashToken } from "@/lib/security";

const verifySchema = z.object({
  email: z.string().trim().email(),
  token: z.string().min(16),
});

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = verifySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid verification parameters" }, { status: 400 });
  }

  const email = parsed.data.email.toLowerCase();
  const tokenHash = hashToken(parsed.data.token);

  const record = await prisma.verificationToken.findUnique({
    where: { tokenHash },
  });

  if (
    !record ||
    record.identifier !== email ||
    record.usedAt !== null ||
    record.expires < new Date()
  ) {
    return NextResponse.json(
      { error: "Verification link is invalid, expired, or already used." },
      { status: 400 }
    );
  }

  await prisma.$transaction(async (tx) => {
    const consumed = await tx.verificationToken.updateMany({
      where: { id: record.id, usedAt: null },
      data: { usedAt: new Date() },
    });
    if (consumed.count === 0) {
      throw new Error("ALREADY_USED");
    }
    await tx.user.update({
      where: { email },
      data: { emailVerified: new Date() },
    });
  });

  return NextResponse.json({ verified: true });
}
