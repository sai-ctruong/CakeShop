import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { recordAuditLog, requireRoleApi } from "@/lib/auth-guards";
import {
  dispatchSingleOutboxEmail,
  processDueOutboxEmails,
} from "@/lib/email-outbox";

export async function GET() {
  const { errorResponse } = await requireRoleApi(["ADMIN", "STAFF"]);
  if (errorResponse) return errorResponse;

  const emails = await prisma.emailOutbox.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    include: {
      order: { select: { orderNumber: true } },
    },
  });

  return NextResponse.json({ emails });
}

const retrySchema = z.object({
  outboxId: z.string().optional(),
  processAllDue: z.boolean().optional(),
});

export async function POST(request: Request) {
  const { actor, errorResponse } = await requireRoleApi(["ADMIN", "STAFF"]);
  if (errorResponse || !actor) return errorResponse!;

  const body = await request.json().catch(() => ({}));
  const parsed = retrySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  if (parsed.data.outboxId) {
    // Allow resetting attempts if retrying manually from Admin
    await prisma.emailOutbox.update({
      where: { id: parsed.data.outboxId },
      data: { status: "PENDING", nextAttemptAt: new Date() },
    });
    const res = await dispatchSingleOutboxEmail(parsed.data.outboxId);
    await recordAuditLog({
      actor,
      action: "EMAIL_MANUAL_RETRY",
      entityType: "EmailOutbox",
      entityId: parsed.data.outboxId,
      metadata: res,
    });
    return NextResponse.json(res);
  }

  const summary = await processDueOutboxEmails(30);
  return NextResponse.json(summary);
}
