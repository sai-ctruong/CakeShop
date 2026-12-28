import nodemailer from "nodemailer";
import { Resend } from "resend";
import { EmailOutboxStatus, type EmailTemplateType, type Locale } from "@prisma/client";
import { prisma } from "./prisma";

interface QueueEmailInput {
  dedupeKey?: string;
  toEmail: string;
  locale: Locale;
  templateType: EmailTemplateType;
  subject: string;
  htmlBody: string;
  textBody: string;
  orderId?: string | null;
  userId?: string | null;
}

export async function enqueueEmail(input: QueueEmailInput) {
  if (input.dedupeKey) {
    const existing = await prisma.emailOutbox.findUnique({
      where: { dedupeKey: input.dedupeKey },
    });
    if (existing) return existing;
  }

  return prisma.emailOutbox.create({
    data: {
      dedupeKey: input.dedupeKey,
      toEmail: input.toEmail,
      locale: input.locale,
      templateType: input.templateType,
      subject: input.subject,
      htmlBody: input.htmlBody,
      textBody: input.textBody,
      orderId: input.orderId ?? null,
      userId: input.userId ?? null,
      status: EmailOutboxStatus.PENDING,
    },
  });
}

async function deliverViaProvider(params: {
  to: string;
  subject: string;
  html: string;
  text: string;
}): Promise<{ messageId: string }> {
  const provider = (process.env.EMAIL_PROVIDER || "smtp").toLowerCase();
  const from =
    process.env.EMAIL_FROM || "MAISON DE CAKE <atelier@maisondecake.local>";

  if (provider === "resend") {
    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
      throw new Error("RESEND_API_KEY is not configured.");
    }
    const resend = new Resend(apiKey);
    const { data, error } = await resend.emails.send({
      from,
      to: params.to,
      subject: params.subject,
      html: params.html,
      text: params.text,
    });
    if (error || !data?.id) {
      throw new Error(error?.message || "Resend delivery failed.");
    }
    return { messageId: data.id };
  }

  // Real SMTP transport (Mailpit, local dev-smtp-server, or production SMTP)
  const host = process.env.SMTP_HOST || (process.env.VERCEL ? "" : "127.0.0.1");
  if (!host) {
    throw new Error("SMTP_HOST is not configured in production environment.");
  }
  const port = Number(process.env.SMTP_PORT || 1025);
  const secure = process.env.SMTP_SECURE === "true";
  const user = process.env.SMTP_USER || "";
  const pass = process.env.SMTP_PASS || "";

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure,
    auth: user ? { user, pass } : undefined,
    connectionTimeout: 5000,
    greetingTimeout: 5000,
    socketTimeout: 10000,
  });

  const info = await transporter.sendMail({
    from,
    to: params.to,
    subject: params.subject,
    html: params.html,
    text: params.text,
  });

  if (!info.messageId) {
    throw new Error("SMTP transport did not return a messageId.");
  }

  return { messageId: info.messageId };
}

export async function dispatchSingleOutboxEmail(outboxId: string): Promise<{
  sent: boolean;
  error?: string;
}> {
  const email = await prisma.emailOutbox.findUnique({ where: { id: outboxId } });
  if (!email) return { sent: false, error: "Outbox item not found" };
  if (email.status === EmailOutboxStatus.SENT) return { sent: true };

  // Optimistically claim processing
  const claimed = await prisma.emailOutbox.updateMany({
    where: {
      id: outboxId,
      status: { in: [EmailOutboxStatus.PENDING, EmailOutboxStatus.FAILED] },
    },
    data: {
      status: EmailOutboxStatus.PROCESSING,
      attempts: { increment: 1 },
    },
  });

  if (claimed.count === 0) {
    return { sent: false, error: "Already processing or sent" };
  }

  try {
    const result = await deliverViaProvider({
      to: email.toEmail,
      subject: email.subject,
      html: email.htmlBody,
      text: email.textBody,
    });

    await prisma.emailOutbox.update({
      where: { id: outboxId },
      data: {
        status: EmailOutboxStatus.SENT,
        providerMessageId: result.messageId,
        sentAt: new Date(),
        lastError: null,
      },
    });
    return { sent: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    const nextAttemptNumber = email.attempts + 1;
    const backoffMinutes = Math.min(60, Math.pow(2, nextAttemptNumber));
    const exhausted = nextAttemptNumber >= email.maxAttempts;

    await prisma.emailOutbox.update({
      where: { id: outboxId },
      data: {
        status: exhausted ? EmailOutboxStatus.FAILED : EmailOutboxStatus.PENDING,
        lastError: message.slice(0, 1000),
        nextAttemptAt: new Date(Date.now() + backoffMinutes * 60 * 1000),
      },
    });
    return { sent: false, error: message };
  }
}

/**
 * Enqueues email inside DB outbox and triggers non-blocking best-effort delivery.
 * NEVER throws to block order creation or auth operations.
 */
export async function queueAndDispatchEmail(input: QueueEmailInput): Promise<{
  outboxId: string;
  sentImmediately: boolean;
  error?: string;
}> {
  const row = await enqueueEmail(input);
  try {
    const res = await dispatchSingleOutboxEmail(row.id);
    return { outboxId: row.id, sentImmediately: res.sent, error: res.error };
  } catch (err) {
    return {
      outboxId: row.id,
      sentImmediately: false,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

export async function processDueOutboxEmails(limit = 20): Promise<{
  processed: number;
  sent: number;
  failed: number;
}> {
  const due = await prisma.emailOutbox.findMany({
    where: {
      status: EmailOutboxStatus.PENDING,
      nextAttemptAt: { lte: new Date() },
    },
    orderBy: { createdAt: "asc" },
    take: limit,
  });

  let sent = 0;
  let failed = 0;
  for (const item of due) {
    const res = await dispatchSingleOutboxEmail(item.id);
    if (res.sent) sent += 1;
    else failed += 1;
  }

  return { processed: due.length, sent, failed };
}
