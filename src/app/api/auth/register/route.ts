import { NextResponse } from "next/server";
import { z } from "zod";
import { EmailTemplateType, Locale, UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  checkRateLimit,
  generateSecureToken,
  getClientIp,
  hashPassword,
} from "@/lib/security";
import { renderAuthEmail } from "@/lib/email-templates";
import { queueAndDispatchEmail } from "@/lib/email-outbox";
import { recordAuditLog } from "@/lib/auth-guards";

const registerSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(160),
  phone: z.string().trim().min(8).max(20).optional().or(z.literal("")),
  password: z.string().min(8).max(128),
  locale: z.enum(["vi", "en"]).optional(),
});

export async function POST(request: Request) {
  const ip = getClientIp(request.headers);
  const limit = checkRateLimit(`register:${ip}`, 8, 15 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many registration attempts. Please wait and try again." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const email = parsed.data.email.toLowerCase();
  const locale: Locale = parsed.data.locale === "en" ? Locale.en : Locale.vi;

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return NextResponse.json(
      {
        error:
          locale === "vi"
            ? "Email này đã được đăng ký."
            : "This email address is already registered.",
      },
      { status: 409 }
    );
  }

  const passwordHash = await hashPassword(parsed.data.password);
  const { rawToken, tokenHash } = generateSecureToken(32);
  const expires = new Date(Date.now() + 24 * 60 * 60 * 1000);

  const user = await prisma.$transaction(async (tx) => {
    const created = await tx.user.create({
      data: {
        email,
        name: parsed.data.name,
        phone: parsed.data.phone || null,
        passwordHash,
        // Strictly CUSTOMER; admin/staff accounts can never be self-registered
        role: UserRole.CUSTOMER,
        preferredLocale: locale,
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        preferredLocale: true,
      },
    });

    await tx.verificationToken.create({
      data: {
        identifier: email,
        tokenHash,
        expires,
      },
    });

    return created;
  });

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://127.0.0.1:3000";
  const prefix = `/${locale}`;
  const verifyUrl = `${appUrl}${prefix}/auth/verify-email?token=${encodeURIComponent(
    rawToken
  )}&email=${encodeURIComponent(email)}`;

  const rendered = renderAuthEmail({
    type: "EMAIL_VERIFICATION",
    locale,
    name: user.name,
    actionUrl: verifyUrl,
  });

  const mailResult = await queueAndDispatchEmail({
    toEmail: email,
    locale,
    templateType: EmailTemplateType.EMAIL_VERIFICATION,
    subject: rendered.subject,
    htmlBody: rendered.htmlBody,
    textBody: rendered.textBody,
    userId: user.id,
  });

  await recordAuditLog({
    actor: { id: user.id, email: user.email, role: user.role },
    action: "USER_REGISTERED",
    entityType: "User",
    entityId: user.id,
    ipAddress: ip,
  });

  return NextResponse.json(
    {
      user,
      emailSent: mailResult.sentImmediately,
      message:
        locale === "vi"
          ? mailResult.sentImmediately
            ? "Đăng ký thành công! Vui lòng kiểm tra email để xác minh tài khoản."
            : "Đăng ký thành công! Email xác minh đã được đưa vào hàng đợi gửi."
          : mailResult.sentImmediately
          ? "Account created! Please check your inbox to verify your email."
          : "Account created! Your verification email is queued for delivery.",
    },
    { status: 201 }
  );
}
