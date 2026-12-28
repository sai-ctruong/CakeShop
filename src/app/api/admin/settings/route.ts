import { NextResponse } from "next/server";
import { z } from "zod";
import { InquiryStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { recordAuditLog, requireRoleApi } from "@/lib/auth-guards";

export async function GET() {
  const { errorResponse } = await requireRoleApi(["ADMIN"]);
  if (errorResponse) return errorResponse;

  const [settings, auditLogs, inquiries] = await Promise.all([
    prisma.storeSettings.upsert({
      where: { id: "default" },
      update: {},
      create: { id: "default" },
    }),
    prisma.auditLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 80,
    }),
    prisma.supportInquiry.findMany({
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
  ]);

  return NextResponse.json({ settings, auditLogs, inquiries });
}

const settingsSchema = z.object({
  type: z.enum(["SETTINGS", "INQUIRY"]).default("SETTINGS"),
  storeName: z.string().trim().min(2).max(100).optional(),
  taglineVi: z.string().trim().max(200).optional(),
  taglineEn: z.string().trim().max(200).optional(),
  phone: z.string().trim().max(30).optional(),
  email: z.string().trim().email().optional(),
  addressVi: z.string().trim().max(250).optional(),
  addressEn: z.string().trim().max(250).optional(),
  openingHoursVi: z.string().trim().max(160).optional(),
  openingHoursEn: z.string().trim().max(160).optional(),
  defaultDailyCapacity: z.number().int().min(1).max(300).optional(),
  defaultSlotCapacity: z.number().int().min(1).max(100).optional(),
  rushOrderHoursThreshold: z.number().int().min(1).max(24).optional(),
  rushOrderSurchargeVnd: z.number().int().min(0).optional(),
  depositThresholdVnd: z.number().int().min(0).optional(),
  depositPercentage: z.number().int().min(10).max(100).optional(),
  bankName: z.string().trim().max(160).optional(),
  bankAccountNumber: z.string().trim().max(80).optional(),
  bankAccountHolder: z.string().trim().max(120).optional(),
  announcementVi: z.string().trim().max(240).nullable().optional(),
  announcementEn: z.string().trim().max(240).nullable().optional(),
  heroTitleVi: z.string().trim().max(160).optional(),
  heroTitleEn: z.string().trim().max(160).optional(),
  heroSubtitleVi: z.string().trim().max(400).optional(),
  heroSubtitleEn: z.string().trim().max(400).optional(),
  inquiryId: z.string().optional(),
  inquiryStatus: z.nativeEnum(InquiryStatus).optional(),
  adminReply: z.string().max(1500).optional().nullable(),
});

export async function PATCH(request: Request) {
  const { actor, errorResponse } = await requireRoleApi(["ADMIN"]);
  if (errorResponse || !actor) return errorResponse!;

  const body = await request.json().catch(() => null);
  const parsed = settingsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid settings payload", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  if (parsed.data.type === "INQUIRY" && parsed.data.inquiryId) {
    const inquiry = await prisma.supportInquiry.update({
      where: { id: parsed.data.inquiryId },
      data: {
        ...(parsed.data.inquiryStatus ? { status: parsed.data.inquiryStatus } : {}),
        ...(parsed.data.adminReply !== undefined
          ? { adminReply: parsed.data.adminReply }
          : {}),
      },
    });
    await recordAuditLog({
      actor,
      action: "SUPPORT_INQUIRY_UPDATED",
      entityType: "SupportInquiry",
      entityId: inquiry.id,
    });
    return NextResponse.json({ inquiry });
  }

  const { type: _t, inquiryId: _i, inquiryStatus: _s, adminReply: _r, ...settingsData } =
    parsed.data;
  void _t;
  void _i;
  void _s;
  void _r;

  const settings = await prisma.storeSettings.upsert({
    where: { id: "default" },
    update: settingsData,
    create: { id: "default", ...settingsData },
  });

  await recordAuditLog({
    actor,
    action: "STORE_SETTINGS_UPDATED",
    entityType: "StoreSettings",
    entityId: "default",
  });

  return NextResponse.json({ settings });
}
