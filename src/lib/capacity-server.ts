import { prisma } from "./prisma";
import {
  addDaysToYmd,
  evaluateSlotLeadTime,
  getVietnamClock,
} from "./timezone";

export interface AvailableSlotView {
  slotId: string;
  code: string;
  labelVi: string;
  labelEn: string;
  startTime: string;
  endTime: string;
  maxCakes: number;
  bookedCakes: number;
  remainingCakes: number;
  isClosed: boolean;
  isFull: boolean;
  eligible: boolean;
  isRush: boolean;
  rushFeeVnd: number;
  unavailableReason?:
    | "CLOSED_DAY"
    | "SLOT_CLOSED"
    | "SLOT_FULL"
    | "DAILY_FULL"
    | "PAST_DATE"
    | "TOO_SOON"
    | "RUSH_NOT_ALLOWED";
}

export async function getDateAvailability(params: {
  dateStr: string;
  requiredCakes?: number;
  requiredPrepHours?: number;
}) {
  const requiredCakes = Math.max(1, params.requiredCakes ?? 1);
  const requiredPrepHours = Math.max(2, params.requiredPrepHours ?? 4);

  const [settings, slots, capacities] = await Promise.all([
    prisma.storeSettings.findUnique({ where: { id: "default" } }),
    prisma.deliverySlot.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
    }),
    prisma.productionCapacity.findMany({
      where: { date: params.dateStr },
    }),
  ]);

  const dailyDefaultMax = settings?.defaultDailyCapacity ?? 24;
  const rushThresholdHours = settings?.rushOrderHoursThreshold ?? 4;
  const rushFeeVnd = settings?.rushOrderSurchargeVnd ?? 80000;

  const dailyCap = capacities.find((c) => c.slotKey === "DAILY");
  const dailyMax = dailyCap?.maxCakes ?? dailyDefaultMax;
  const dailyBooked = dailyCap?.bookedCakes ?? 0;
  const dailyRemaining = Math.max(0, dailyMax - dailyBooked);
  const dayClosed = dailyCap?.isClosed ?? false;
  const dayAllowsRush = dailyCap?.allowRushOrders ?? true;

  const slotViews: AvailableSlotView[] = slots.map((slot) => {
    const cap = capacities.find((c) => c.slotKey === slot.id);
    const maxCakes = cap?.maxCakes ?? slot.defaultCapacity;
    const bookedCakes = cap?.bookedCakes ?? 0;
    const remainingSlot = Math.max(0, maxCakes - bookedCakes);
    const remainingCakes = Math.min(remainingSlot, dailyRemaining);
    const slotClosed = cap?.isClosed ?? false;
    const allowRush = dayAllowsRush && (cap?.allowRushOrders ?? true);

    const leadTime = evaluateSlotLeadTime({
      dateStr: params.dateStr,
      slotStartTime: slot.startTime,
      requiredPrepHours,
      rushThresholdHours,
      allowRush,
    });

    let unavailableReason: AvailableSlotView["unavailableReason"];
    if (dayClosed) unavailableReason = "CLOSED_DAY";
    else if (slotClosed) unavailableReason = "SLOT_CLOSED";
    else if (dailyRemaining < requiredCakes) unavailableReason = "DAILY_FULL";
    else if (remainingSlot < requiredCakes) unavailableReason = "SLOT_FULL";
    else if (!leadTime.eligible) unavailableReason = leadTime.reason;

    return {
      slotId: slot.id,
      code: slot.code,
      labelVi: slot.labelVi,
      labelEn: slot.labelEn,
      startTime: slot.startTime,
      endTime: slot.endTime,
      maxCakes,
      bookedCakes,
      remainingCakes,
      isClosed: dayClosed || slotClosed,
      isFull: remainingSlot < requiredCakes || dailyRemaining < requiredCakes,
      eligible: !unavailableReason,
      isRush: leadTime.isRush,
      rushFeeVnd: leadTime.isRush ? rushFeeVnd : 0,
      unavailableReason,
    };
  });

  return {
    date: params.dateStr,
    isClosed: dayClosed,
    closedReasonVi: dailyCap?.closedReasonVi ?? null,
    closedReasonEn: dailyCap?.closedReasonEn ?? null,
    dailyMax,
    dailyBooked,
    dailyRemaining,
    slots: slotViews,
  };
}

export async function getUpcomingDatesSummary(days = 14) {
  const today = getVietnamClock().dateStr;
  const dates: string[] = [];
  for (let i = 0; i < days; i++) {
    dates.push(addDaysToYmd(today, i));
  }
  const caps = await prisma.productionCapacity.findMany({
    where: { date: { in: dates }, slotKey: "DAILY" },
  });
  const settings = await prisma.storeSettings.findUnique({
    where: { id: "default" },
  });
  const defaultMax = settings?.defaultDailyCapacity ?? 24;

  return dates.map((d) => {
    const cap = caps.find((c) => c.date === d);
    return {
      date: d,
      isClosed: cap?.isClosed ?? false,
      maxCakes: cap?.maxCakes ?? defaultMax,
      bookedCakes: cap?.bookedCakes ?? 0,
      remainingCakes: Math.max(0, (cap?.maxCakes ?? defaultMax) - (cap?.bookedCakes ?? 0)),
    };
  });
}
