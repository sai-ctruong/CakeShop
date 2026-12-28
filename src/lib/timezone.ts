import { APP_TIMEZONE } from "./constants";

export interface VietnamClock {
  dateStr: string; // YYYY-MM-DD
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  minutesSinceMidnight: number;
}

export function getVietnamClock(now: Date = new Date()): VietnamClock {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: APP_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(now);

  const get = (type: string) =>
    Number(parts.find((p) => p.type === type)?.value ?? "0");
  const year = get("year");
  const month = get("month");
  const day = get("day");
  const rawHour = get("hour");
  const hour = rawHour === 24 ? 0 : rawHour;
  const minute = get("minute");
  const pad = (n: number) => String(n).padStart(2, "0");

  return {
    dateStr: `${year}-${pad(month)}-${pad(day)}`,
    year,
    month,
    day,
    hour,
    minute,
    minutesSinceMidnight: hour * 60 + minute,
  };
}

export function addDaysToYmd(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days, 12, 0, 0));
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${dt.getUTCFullYear()}-${pad(dt.getUTCMonth() + 1)}-${pad(
    dt.getUTCDate()
  )}`;
}

export function parseSlotStartTimestampVn(
  dateStr: string,
  startTime: string
): Date {
  // Asia/Ho_Chi_Minh is fixed UTC+07:00 (no DST)
  return new Date(`${dateStr}T${startTime}:00+07:00`);
}

export interface SlotLeadTimeEvaluation {
  eligible: boolean;
  isRush: boolean;
  hoursUntilSlot: number;
  reason?: "PAST_DATE" | "TOO_SOON" | "RUSH_NOT_ALLOWED";
}

export function evaluateSlotLeadTime(params: {
  dateStr: string;
  slotStartTime: string;
  requiredPrepHours: number;
  rushThresholdHours: number;
  allowRush: boolean;
  now?: Date;
}): SlotLeadTimeEvaluation {
  const now = params.now ?? new Date();
  const slotStart = parseSlotStartTimestampVn(
    params.dateStr,
    params.slotStartTime
  );
  const diffMs = slotStart.getTime() - now.getTime();
  const hoursUntilSlot = diffMs / (1000 * 60 * 60);

  if (hoursUntilSlot <= 0) {
    return {
      eligible: false,
      isRush: false,
      hoursUntilSlot,
      reason: "PAST_DATE",
    };
  }

  // Absolute minimum rush baking window is 2 hours
  const minimumRushHours = Math.max(2, Math.floor(params.requiredPrepHours / 2));

  if (hoursUntilSlot >= params.requiredPrepHours) {
    return {
      eligible: true,
      isRush: false,
      hoursUntilSlot,
    };
  }

  if (
    hoursUntilSlot >= minimumRushHours &&
    hoursUntilSlot <= params.rushThresholdHours
  ) {
    if (!params.allowRush) {
      return {
        eligible: false,
        isRush: true,
        hoursUntilSlot,
        reason: "RUSH_NOT_ALLOWED",
      };
    }
    return {
      eligible: true,
      isRush: true,
      hoursUntilSlot,
    };
  }

  return {
    eligible: false,
    isRush: false,
    hoursUntilSlot,
    reason: "TOO_SOON",
  };
}
