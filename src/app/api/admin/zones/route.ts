import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { recordAuditLog, requireRoleApi } from "@/lib/auth-guards";

export async function GET() {
  const { errorResponse } = await requireRoleApi(["ADMIN"]);
  if (errorResponse) return errorResponse;
  const zones = await prisma.deliveryZone.findMany({ orderBy: { sortOrder: "asc" } });
  return NextResponse.json({ zones });
}

const updateZoneSchema = z.object({
  id: z.string().min(1),
  baseFeeVnd: z.number().int().min(0),
  freeShippingThresholdVnd: z.number().int().min(0).nullable(),
  multiTierSurchargeVnd: z.number().int().min(0),
  isSupported: z.boolean(),
});

export async function PATCH(request: Request) {
  const { actor, errorResponse } = await requireRoleApi(["ADMIN"]);
  if (errorResponse || !actor) return errorResponse!;

  const body = await request.json().catch(() => null);
  const parsed = updateZoneSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid zone update" }, { status: 400 });
  }

  const zone = await prisma.deliveryZone.update({
    where: { id: parsed.data.id },
    data: {
      baseFeeVnd: parsed.data.baseFeeVnd,
      freeShippingThresholdVnd: parsed.data.freeShippingThresholdVnd,
      multiTierSurchargeVnd: parsed.data.multiTierSurchargeVnd,
      isSupported: parsed.data.isSupported,
    },
  });

  await recordAuditLog({
    actor,
    action: "DELIVERY_ZONE_UPDATED",
    entityType: "DeliveryZone",
    entityId: zone.id,
    metadata: parsed.data,
  });

  return NextResponse.json({ zone });
}
