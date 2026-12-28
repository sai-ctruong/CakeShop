import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getDateAvailability, getUpcomingDatesSummary } from "@/lib/capacity-server";
import { getVietnamClock } from "@/lib/timezone";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const dateStr = searchParams.get("date") || getVietnamClock().dateStr;
  const requiredCakes = Math.max(1, Number(searchParams.get("cakes") || 1));
  const requiredPrepHours = Math.max(2, Number(searchParams.get("prepHours") || 4));

  const [availability, upcomingDates, zones, settings] = await Promise.all([
    getDateAvailability({ dateStr, requiredCakes, requiredPrepHours }),
    getUpcomingDatesSummary(14),
    prisma.deliveryZone.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.storeSettings.findUnique({ where: { id: "default" } }),
  ]);

  return NextResponse.json({
    availability,
    slots: availability.slots,
    upcomingDates,
    zones,
    settings: settings
      ? {
          storeName: settings.storeName,
          addressVi: settings.addressVi,
          addressEn: settings.addressEn,
          phone: settings.phone,
          email: settings.email,
          openingHoursVi: settings.openingHoursVi,
          openingHoursEn: settings.openingHoursEn,
          rushOrderSurchargeVnd: settings.rushOrderSurchargeVnd,
          depositThresholdVnd: settings.depositThresholdVnd,
          depositPercentage: settings.depositPercentage,
          bankName: settings.bankName,
          bankAccountNumber: settings.bankAccountNumber,
          bankAccountHolder: settings.bankAccountHolder,
          bankTransferPrefix: settings.bankTransferPrefix,
        }
      : null,
  });
}
