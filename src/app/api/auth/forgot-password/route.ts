import { NextResponse } from "next/server";
import { z } from "zod";
import { EmailTemplateType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { checkRateLimit, generateSecureToken, getClientIp } from "@/lib/security";
import { renderAuthEmail } from "@/lib/email-templates";
import { queueAndDispatchEmail } from "@/lib/email-outbox";

const forgotSchema = z.object({
  email: z.string().trim().email(),
  locale: z.enum(["vi", "en"]).optional(),
});

export async function POST(request: Request) {
  const ip = getClientIp(request.headers);
  const limit = checkRateLimit(`forgot:${ip}`, 6, 15 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please wait before trying again." },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = forgotSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Valid email required" }, { status: 400 });
  }

  const email = parsed.data.email.toLowerCase();
  const user = await prisma.user.findUnique({ where: { email } });

  if (user && user.isActive) {
    const { rawToken, tokenHash } = generateSecureToken(32);
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    await prisma.passwordResetToken.create({
      data: {
        userId: user.id,
        tokenHash,
        expiresAt,
      },
    });

    const locale = parsed.data.locale ?? user.preferredLocale;
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://127.0.0.1:3000";
    const prefix = `/${locale}`;
    const resetUrl = `${appUrl}${prefix}/auth/reset-password?token=${encodeURIComponent(
      rawToken
    )}`;

    const rendered = renderAuthEmail({
      type: "PASSWORD_RESET",
      locale,
      name: user.name,
      actionUrl: resetUrl,
    });

    await queueAndDispatchEmail({
      toEmail: user.email,
      locale,
      templateType: EmailTemplateType.PASSWORD_RESET,
      subject: rendered.subject,
      htmlBody: rendered.htmlBody,
      textBody: rendered.textBody,
      userId: user.id,
    });
  }

  // Always neutral to avoid leaking account existence
  return NextResponse.json({
    ok: true,
    message:
      parsed.data.locale === "en"
        ? "If an account exists for that email, password reset instructions have been queued."
        : "Nếu email tồn tại trong hệ thống, liên kết đặt lại mật khẩu đã được gửi.",
  });
}
