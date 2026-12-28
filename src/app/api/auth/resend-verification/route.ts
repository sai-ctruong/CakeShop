import { NextResponse } from "next/server";
import { EmailTemplateType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getCurrentActor } from "@/lib/auth-guards";
import { checkRateLimit, generateSecureToken } from "@/lib/security";
import { renderAuthEmail } from "@/lib/email-templates";
import { queueAndDispatchEmail } from "@/lib/email-outbox";

export async function POST() {
  const actor = await getCurrentActor();
  if (!actor) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }
  if (actor.emailVerified) {
    return NextResponse.json({ alreadyVerified: true });
  }

  const limit = checkRateLimit(`resend-verify:${actor.id}`, 3, 10 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Please wait before requesting another verification email." },
      { status: 429 }
    );
  }

  const { rawToken, tokenHash } = generateSecureToken(32);
  await prisma.verificationToken.create({
    data: {
      identifier: actor.email,
      tokenHash,
      expires: new Date(Date.now() + 24 * 60 * 60 * 1000),
    },
  });

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://127.0.0.1:3000";
  const prefix = `/${actor.preferredLocale}`;
  const verifyUrl = `${appUrl}${prefix}/auth/verify-email?token=${encodeURIComponent(
    rawToken
  )}&email=${encodeURIComponent(actor.email)}`;

  const rendered = renderAuthEmail({
    type: "EMAIL_VERIFICATION",
    locale: actor.preferredLocale,
    name: actor.name,
    actionUrl: verifyUrl,
  });

  const mailResult = await queueAndDispatchEmail({
    toEmail: actor.email,
    locale: actor.preferredLocale,
    templateType: EmailTemplateType.EMAIL_VERIFICATION,
    subject: rendered.subject,
    htmlBody: rendered.htmlBody,
    textBody: rendered.textBody,
    userId: actor.id,
  });

  return NextResponse.json({ emailSent: mailResult.sentImmediately });
}
