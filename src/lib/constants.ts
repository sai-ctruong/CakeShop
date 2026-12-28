export const APP_NAME = "MAISON DE CAKE";
export const APP_TIMEZONE = "Asia/Ho_Chi_Minh";
export const SUPPORTED_LOCALES = ["vi", "en"] as const;
export type AppLocale = (typeof SUPPORTED_LOCALES)[number];
export const DEFAULT_LOCALE: AppLocale = "vi";

// Maison Rewards Loyalty Constants (Section 9)
export const LOYALTY_EARN_UNIT_VND = 10000; // 10,000đ net merchandise paid = 1 point
export const LOYALTY_POINT_VALUE_VND = 500; // 1 point = 500đ discount
export const LOYALTY_MAX_DISCOUNT_PERCENT = 20; // Max 20% of merchandise subtotal after voucher
export const LOYALTY_TIER_THRESHOLDS = {
  MEMBER: 0,
  SILVER: 200,
  GOLD: 500,
} as const;

export const ACCESSORY_OPTIONS = [
  {
    code: "number-candle",
    labelVi: "Nến số tuổi sinh nhật",
    labelEn: "Birthday number candle",
    priceVnd: 25000,
  },
  {
    code: "spiral-candles",
    labelVi: "Bộ 10 nến xoắn pastel",
    labelEn: "Set of 10 pastel spiral candles",
    priceVnd: 35000,
  },
  {
    code: "greeting-card",
    labelVi: "Thiệp chúc mừng viết tay",
    labelEn: "Handwritten greeting card",
    priceVnd: 30000,
  },
  {
    code: "gift-box-ribbon",
    labelVi: "Hộp quà cao cấp thắt nơ",
    labelEn: "Ribbon gift box upgrade",
    priceVnd: 65000,
  },
  {
    code: "cutlery-set",
    labelVi: "Bộ dao cắt & đĩa giấy (10 người)",
    labelEn: "Cake knife & plate set (10 guests)",
    priceVnd: 20000,
  },
] as const;

export type AccessoryCode = (typeof ACCESSORY_OPTIONS)[number]["code"];

// Simplified 5-status core flow (+ optional OUT_FOR_DELIVERY for delivery orders)
export const ORDER_TRANSITIONS: Record<string, readonly string[]> = {
  PENDING_CONFIRMATION: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["IN_PRODUCTION", "CANCELLED"],
  IN_PRODUCTION: ["OUT_FOR_DELIVERY", "COMPLETED", "CANCELLED"],
  OUT_FOR_DELIVERY: ["COMPLETED", "CANCELLED"],
  READY_FOR_PICKUP: ["COMPLETED", "CANCELLED"],
  DELIVERED: ["COMPLETED"],
  COMPLETED: [],
  CANCELLED: [],
};

export const CANCELLABLE_BY_CUSTOMER_STATUSES = [
  "PENDING_CONFIRMATION",
  "CONFIRMED",
] as const;

export const OCCASION_CODES = [
  "birthday",
  "anniversary",
  "wedding",
  "celebration",
  "gifting",
  "afternoon-tea",
] as const;

export const FLAVOR_CODES = [
  "strawberry",
  "chocolate",
  "matcha",
  "red-velvet",
  "blueberry",
  "mango",
  "coffee",
  "pistachio",
  "peach-oolong",
  "biscoff",
  "vanilla",
  "cherry",
  "lemon",
  "rose-lychee",
] as const;
