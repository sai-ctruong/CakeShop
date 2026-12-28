import crypto from "crypto";
import { APP_TIMEZONE, type AppLocale } from "./constants";

export function formatVnd(amountVnd: number, locale: AppLocale = "vi"): string {
  const safeInt = Math.round(Number.isFinite(amountVnd) ? amountVnd : 0);
  if (locale === "en") {
    return `${new Intl.NumberFormat("en-US", {
      maximumFractionDigits: 0,
    }).format(safeInt)} VND`;
  }
  return `${new Intl.NumberFormat("vi-VN", {
    maximumFractionDigits: 0,
  }).format(safeInt)}đ`;
}

export function formatDateTimeVn(
  date: Date | string,
  locale: AppLocale = "vi"
): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat(locale === "vi" ? "vi-VN" : "en-GB", {
    timeZone: APP_TIMEZONE,
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(d);
}

export function formatDateVn(
  dateStr: string,
  locale: AppLocale = "vi"
): string {
  const parts = dateStr.split("-");
  if (parts.length !== 3) return dateStr;
  const [y, m, d] = parts.map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d, 5, 0, 0));
  return new Intl.DateTimeFormat(locale === "vi" ? "vi-VN" : "en-GB", {
    timeZone: APP_TIMEZONE,
    weekday: "short",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(dt);
}

export function generateOrderNumber(dateYmd: string): string {
  const compact = dateYmd.replace(/-/g, "");
  const rand = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `MDC-${compact}-${rand}`;
}

export function generateTrackingCode(): string {
  const bytes = crypto.randomBytes(5).toString("hex").toUpperCase();
  return `TRK-${bytes.slice(0, 4)}-${bytes.slice(4, 10)}`;
}

export function slugify(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function cn(...classes: Array<string | undefined | null | false>): string {
  return classes.filter(Boolean).join(" ");
}
