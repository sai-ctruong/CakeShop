"use client";

import { useEffect, useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useSession } from "next-auth/react";
import {
  AlertCircle,
  ArrowRight,
  Award,
  Building2,
  CheckCircle2,
  Clock,
  CreditCard,
  Store,
  Tag,
  Truck,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { useUiStore } from "@/store/ui-store";
import { formatVnd } from "@/lib/format";
import { addDaysToYmd, getVietnamClock } from "@/lib/timezone";
import {
  LOYALTY_EARN_UNIT_VND,
  LOYALTY_MAX_DISCOUNT_PERCENT,
  LOYALTY_POINT_VALUE_VND,
  type AppLocale,
} from "@/lib/constants";

interface AvailabilityPayload {
  date: string;
  zones: Array<{
    id: string;
    code: string;
    nameVi: string;
    nameEn: string;
    baseFeeVnd: number;
    freeShippingThresholdVnd: number | null;
    multiTierSurchargeVnd: number;
    isSupported: boolean;
  }>;
  slots: Array<{
    slotId: string;
    code: string;
    labelVi: string;
    labelEn: string;
  }>;
}

interface OrderSuccessState {
  orderNumber: string;
  trackingCode: string;
  totalVnd: number;
  pointsRedeemed: number;
  pointsDiscountVnd: number;
  estimatedPointsEarn: number;
  paymentMethod: string;
  paymentAction?: {
    mode: string;
    bankName?: string;
    accountNumber?: string;
    accountHolder?: string;
    transferContent?: string;
    amountVnd?: number;
  };
}

export default function CheckoutPage() {
  const t = useTranslations("checkout");
  const tCart = useTranslations("cart");
  const tRewards = useTranslations("rewards");
  const locale = useLocale() as AppLocale;
  const isVi = locale === "vi";
  const { data: session } = useSession();

  const cart = useUiStore((s) => s.cart);
  const fetchCart = useUiStore((s) => s.fetchCart);
  const applyCoupon = useUiStore((s) => s.applyCoupon);

  const defaultDate = useMemo(
    () => addDaysToYmd(getVietnamClock().dateStr, 1),
    []
  );

  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [deliveryMethod, setDeliveryMethod] = useState<"DELIVERY" | "PICKUP">(
    "DELIVERY"
  );
  const [deliveryZoneId, setDeliveryZoneId] = useState("");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [deliveryDate, setDeliveryDate] = useState(defaultDate);
  const [deliverySlotId, setDeliverySlotId] = useState("");
  const [deliveryNotes, setDeliveryNotes] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"COD" | "BANK_TRANSFER">(
    "COD"
  );

  // Coupon
  const [couponInput, setCouponInput] = useState("");
  const [couponErr, setCouponErr] = useState<string | null>(null);

  // Loyalty redemption
  const [loyaltyBalance, setLoyaltyBalance] = useState<number>(0);
  const [loyaltyTier, setLoyaltyTier] = useState<string>("MEMBER");
  const [usePoints, setUsePoints] = useState(false);
  const [pointsInput, setPointsInput] = useState(0);

  const [availability, setAvailability] = useState<AvailabilityPayload | null>(
    null
  );
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [success, setSuccess] = useState<OrderSuccessState | null>(null);
  const [idempotencyKey] = useState(() => `chk-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`);

  useEffect(() => {
    fetchCart();
  }, [fetchCart]);

  useEffect(() => {
    if (session?.user) {
      setCustomerName((prev) => prev || session.user.name || "");
      setCustomerEmail((prev) => prev || session.user.email || "");
      fetch("/api/account", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (d?.user?.phone) setCustomerPhone((prev) => prev || d.user.phone);
          const defAddr = d?.user?.addresses?.[0];
          if (defAddr) {
            setDeliveryAddress((prev) => prev || `${defAddr.streetAddress}, ${defAddr.district}`);
          }
        })
        .catch(() => {});

      fetch("/api/account/loyalty", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (d?.account) {
            setLoyaltyBalance(d.account.pointsBalance ?? 0);
            setLoyaltyTier(d.account.tier ?? "MEMBER");
          }
        })
        .catch(() => {});
    }
  }, [session?.user]);

  useEffect(() => {
    fetch(`/api/availability?date=${deliveryDate}&prepHours=4`, {
      cache: "no-store",
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((raw) => {
        if (!raw) return;
        const normalized: AvailabilityPayload = {
          date: raw.date ?? raw.availability?.date ?? deliveryDate,
          zones: raw.zones ?? [],
          slots: raw.slots ?? raw.availability?.slots ?? [],
        };
        setAvailability(normalized);
        if (!deliveryZoneId && normalized.zones.length > 0) {
          const firstSupported = normalized.zones.find((z) => z.isSupported);
          if (firstSupported) setDeliveryZoneId(firstSupported.id);
        }
        if (!deliverySlotId && normalized.slots.length > 0) {
          setDeliverySlotId(normalized.slots[0].slotId);
        }
      })
      .catch(() => {});
  }, [deliveryDate, deliveryZoneId, deliverySlotId]);

  // Authoritative client preview matching server rules
  const merchandiseTotal = cart.subtotalVnd + cart.accessoriesFeeVnd;
  const afterVoucherVnd = Math.max(0, merchandiseTotal - cart.discountVnd);
  const maxDiscountByCapVnd = Math.floor(
    (afterVoucherVnd * LOYALTY_MAX_DISCOUNT_PERCENT) / 100
  );
  const maxUsablePoints = Math.max(
    0,
    Math.min(loyaltyBalance, Math.floor(maxDiscountByCapVnd / LOYALTY_POINT_VALUE_VND))
  );

  const effectivePointsToUse = usePoints
    ? Math.max(0, Math.min(pointsInput, maxUsablePoints))
    : 0;
  const pointsDiscountVnd = effectivePointsToUse * LOYALTY_POINT_VALUE_VND;

  const selectedZone = availability?.zones.find((z) => z.id === deliveryZoneId);
  let shippingFeeVnd = 0;
  if (deliveryMethod === "DELIVERY" && selectedZone?.isSupported) {
    const free =
      selectedZone.freeShippingThresholdVnd !== null &&
      afterVoucherVnd >= selectedZone.freeShippingThresholdVnd &&
      !cart.hasMultiTier;
    shippingFeeVnd = free ? 0 : selectedZone.baseFeeVnd;
    if (cart.hasMultiTier) shippingFeeVnd += selectedZone.multiTierSurchargeVnd;
  }

  const finalTotalVnd = Math.max(
    0,
    afterVoucherVnd - pointsDiscountVnd + shippingFeeVnd
  );

  const estimatedPointsEarn = Math.floor(
    Math.max(0, afterVoucherVnd - pointsDiscountVnd) / LOYALTY_EARN_UNIT_VND
  );

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    setCouponErr(null);
    const res = await applyCoupon(couponInput.trim());
    if (!res.ok) setCouponErr(res.error || "Invalid voucher");
    else setCouponInput("");
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setErrorMsg(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-idempotency-key": idempotencyKey,
        },
        body: JSON.stringify({
          idempotencyKey,
          locale,
          customerName,
          customerEmail,
          customerPhone,
          recipientName: customerName,
          recipientPhone: customerPhone,
          deliveryMethod,
          deliveryZoneId: deliveryMethod === "DELIVERY" ? deliveryZoneId : null,
          deliveryAddress: deliveryMethod === "DELIVERY" ? deliveryAddress : null,
          deliveryDate,
          deliverySlotId,
          deliveryNotes: deliveryNotes || null,
          paymentMethod,
          couponCode: cart.couponCode,
          pointsToRedeem: effectivePointsToUse,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data.error || "Could not create order");
        return;
      }

      await fetchCart();
      setSuccess({
        orderNumber: data.order.orderNumber,
        trackingCode: data.order.trackingCode,
        totalVnd: data.order.totalVnd,
        pointsRedeemed: data.order.pointsRedeemed ?? 0,
        pointsDiscountVnd: data.order.pointsDiscountVnd ?? 0,
        estimatedPointsEarn,
        paymentMethod: data.order.paymentMethod,
        paymentAction: data.paymentAction,
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (success) {
    return (
      <div className="bg-bg py-12 sm:py-16">
        <div className="mx-auto max-w-2xl px-4">
          <div className="rounded-3xl border border-border bg-surface p-7 text-center shadow-[var(--shadow-card)] sm:p-10">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[var(--success)]/15 text-[var(--success)]">
              <CheckCircle2 className="h-8 w-8" />
            </span>
            <h1 className="mt-4 font-heading text-2xl font-extrabold text-ink sm:text-3xl">
              {t("successTitle")}
            </h1>
            <p className="mt-2 text-sm text-ink-muted">{t("successSubtitle")}</p>

            <div className="mt-6 grid gap-3 rounded-2xl border border-border bg-bg p-5 text-left text-sm sm:grid-cols-2">
              <div>
                <p className="text-xs text-ink-muted">{t("orderNumber")}</p>
                <p
                  data-testid="success-order-number"
                  className="font-heading text-base font-extrabold text-ink"
                >
                  {success.orderNumber}
                </p>
              </div>
              <div>
                <p className="text-xs text-ink-muted">{t("trackingCode")}</p>
                <p className="font-heading text-base font-extrabold text-primary">
                  {success.trackingCode}
                </p>
              </div>
              <div>
                <p className="text-xs text-ink-muted">{t("total")}</p>
                <p className="text-lg font-extrabold text-primary tabular-nums">
                  {formatVnd(success.totalVnd, locale)}
                </p>
              </div>
              <div>
                <p className="text-xs text-ink-muted">Maison Rewards</p>
                <p className="font-bold text-gold-ink">
                  +{success.estimatedPointsEarn} pts{" "}
                  <span className="text-xs font-normal text-ink-muted">
                    ({isVi ? "khi hoàn thành" : "upon completion"})
                  </span>
                </p>
              </div>
            </div>

            {success.paymentAction?.mode === "BANK_TRANSFER" && (
              <div className="mt-5 rounded-2xl border border-secondary bg-primary-soft p-5 text-left text-sm">
                <p className="flex items-center gap-2 font-bold text-primary">
                  <Building2 className="h-4 w-4" />
                  {t("bankTransferInstructions")}
                </p>
                <div className="mt-2.5 space-y-1 text-ink">
                  <p>
                    <strong>{success.paymentAction.bankName}</strong>
                  </p>
                  <p>
                    STK: <strong>{success.paymentAction.accountNumber}</strong> ·{" "}
                    {success.paymentAction.accountHolder}
                  </p>
                  <p>
                    {t("transferContent")}:{" "}
                    <strong className="text-primary">
                      {success.paymentAction.transferContent}
                    </strong>
                  </p>
                </div>
              </div>
            )}

            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <Link
                href={`/track-order?code=${success.orderNumber}`}
                className="inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-bold text-white hover:bg-primary-hover dark:text-[#18151B]"
              >
                <span>{t("trackOrderBtn")}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/shop"
                className="rounded-full border border-border bg-bg px-6 py-3 text-sm font-bold text-ink"
              >
                {tCart("continueShopping")}
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (cart.items.length === 0) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <h1 className="font-heading text-2xl font-extrabold text-ink">
          {tCart("emptyTitle")}
        </h1>
        <p className="mt-2 text-sm text-ink-muted">{tCart("emptyDesc")}</p>
        <Link
          href="/shop"
          className="mt-6 inline-block rounded-full bg-primary px-6 py-3 text-sm font-bold text-white dark:text-[#18151B]"
        >
          {tCart("continueShopping")}
        </Link>
      </div>
    );
  }

  return (
    <div className="bg-bg py-8 sm:py-12">
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
        <div className="pb-6">
          <h1 className="font-heading text-3xl font-extrabold text-ink sm:text-4xl">
            {t("title")}
          </h1>
          <p className="mt-1.5 text-[15px] text-ink-muted">{t("subtitle")}</p>
        </div>

        <form
          onSubmit={handleSubmitOrder}
          className="grid gap-8 lg:grid-cols-12 lg:items-start"
        >
          {/* Left Form Column */}
          <div className="space-y-6 lg:col-span-7">
            {/* 1. Customer Info */}
            <div className="rounded-3xl border border-border bg-surface p-6 shadow-[var(--shadow-card)]">
              <h2 className="font-heading text-lg font-bold text-ink">
                {t("customerSection")}
              </h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label htmlFor="chk-name" className="text-xs font-bold text-ink-muted">
                    {t("fullName")} *
                  </label>
                  <input
                    id="chk-name"
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-border bg-bg px-3.5 py-2.5 text-sm text-ink focus:border-primary focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="chk-email" className="text-xs font-bold text-ink-muted">
                    {t("email")} *
                  </label>
                  <input
                    id="chk-email"
                    type="email"
                    required
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-border bg-bg px-3.5 py-2.5 text-sm text-ink focus:border-primary focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="chk-phone" className="text-xs font-bold text-ink-muted">
                    {t("phone")} *
                  </label>
                  <input
                    id="chk-phone"
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-border bg-bg px-3.5 py-2.5 text-sm text-ink focus:border-primary focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* 2. Delivery & Schedule */}
            <div className="rounded-3xl border border-border bg-surface p-6 shadow-[var(--shadow-card)]">
              <h2 className="font-heading text-lg font-bold text-ink">
                {t("scheduleSection")}
              </h2>

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setDeliveryMethod("DELIVERY")}
                  className={`flex items-center gap-3 rounded-2xl border-2 p-4 text-left transition-all ${
                    deliveryMethod === "DELIVERY"
                      ? "border-primary bg-primary-soft"
                      : "border-border bg-bg"
                  }`}
                >
                  <Truck className="h-5 w-5 shrink-0 text-primary" />
                  <span className="text-sm font-bold text-ink">
                    {t("methodDelivery")}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setDeliveryMethod("PICKUP")}
                  className={`flex items-center gap-3 rounded-2xl border-2 p-4 text-left transition-all ${
                    deliveryMethod === "PICKUP"
                      ? "border-primary bg-primary-soft"
                      : "border-border bg-bg"
                  }`}
                >
                  <Store className="h-5 w-5 shrink-0 text-primary" />
                  <span className="text-sm font-bold text-ink">
                    {t("methodPickup")}
                  </span>
                </button>
              </div>

              {deliveryMethod === "DELIVERY" && (
                <div className="mt-4 space-y-4">
                  <div>
                    <label
                      htmlFor="chk-zone"
                      className="text-xs font-bold text-ink-muted"
                    >
                      {t("deliveryZone")} *
                    </label>
                    <select
                      id="chk-zone"
                      value={deliveryZoneId}
                      onChange={(e) => setDeliveryZoneId(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-border bg-bg px-3.5 py-2.5 text-sm text-ink focus:border-primary focus:outline-none"
                    >
                      {(availability?.zones ?? [])
                        .filter((z) => z.isSupported)
                        .map((z) => (
                          <option key={z.id} value={z.id}>
                            {isVi ? z.nameVi : z.nameEn} ({formatVnd(z.baseFeeVnd, locale)})
                          </option>
                        ))}
                    </select>
                  </div>
                  <div>
                    <label
                      htmlFor="chk-address"
                      className="text-xs font-bold text-ink-muted"
                    >
                      {t("address")} *
                    </label>
                    <input
                      id="chk-address"
                      type="text"
                      required
                      value={deliveryAddress}
                      onChange={(e) => setDeliveryAddress(e.target.value)}
                      placeholder={
                        isVi
                          ? "Số nhà, tên đường, phường, quận..."
                          : "House number, street, ward, district..."
                      }
                      className="mt-1.5 w-full rounded-xl border border-border bg-bg px-3.5 py-2.5 text-sm text-ink focus:border-primary focus:outline-none"
                    />
                  </div>
                </div>
              )}

              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="chk-date"
                    className="text-xs font-bold text-ink-muted"
                  >
                    {t("deliveryDate")} *
                  </label>
                  <input
                    id="chk-date"
                    type="date"
                    required
                    min={getVietnamClock().dateStr}
                    value={deliveryDate}
                    onChange={(e) => setDeliveryDate(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-border bg-bg px-3.5 py-2.5 text-sm text-ink focus:border-primary focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="chk-slot"
                    className="text-xs font-bold text-ink-muted"
                  >
                    {t("deliverySlot")} *
                  </label>
                  <select
                    id="chk-slot"
                    required
                    value={deliverySlotId}
                    onChange={(e) => setDeliverySlotId(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-border bg-bg px-3.5 py-2.5 text-sm text-ink focus:border-primary focus:outline-none"
                  >
                    {(availability?.slots ?? []).map((s) => (
                      <option key={s.slotId} value={s.slotId}>
                        {isVi ? s.labelVi : s.labelEn}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="mt-4">
                <label
                  htmlFor="chk-notes"
                  className="text-xs font-bold text-ink-muted"
                >
                  {t("deliveryNotes")}
                </label>
                <textarea
                  id="chk-notes"
                  rows={2}
                  value={deliveryNotes}
                  onChange={(e) => setDeliveryNotes(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-border bg-bg px-3.5 py-2.5 text-sm text-ink focus:border-primary focus:outline-none"
                />
              </div>
            </div>

            {/* 3. Payment Method (COD & Bank Transfer ONLY) */}
            <div className="rounded-3xl border border-border bg-surface p-6 shadow-[var(--shadow-card)]">
              <h2 className="font-heading text-lg font-bold text-ink">
                {t("paymentSection")}
              </h2>

              <div className="mt-4 space-y-3">
                <label
                  className={`flex cursor-pointer items-start gap-3 rounded-2xl border-2 p-4 transition-all ${
                    paymentMethod === "COD"
                      ? "border-primary bg-primary-soft"
                      : "border-border bg-bg"
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    checked={paymentMethod === "COD"}
                    onChange={() => setPaymentMethod("COD")}
                    className="mt-1 accent-[var(--primary)]"
                  />
                  <div>
                    <p className="flex items-center gap-2 text-sm font-bold text-ink">
                      <CreditCard className="h-4 w-4 text-primary" />
                      {t("paymentCod")}
                    </p>
                    <p className="mt-0.5 text-xs text-ink-muted">
                      {t("paymentCodDesc")}
                    </p>
                  </div>
                </label>

                <label
                  className={`flex cursor-pointer items-start gap-3 rounded-2xl border-2 p-4 transition-all ${
                    paymentMethod === "BANK_TRANSFER"
                      ? "border-primary bg-primary-soft"
                      : "border-border bg-bg"
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    checked={paymentMethod === "BANK_TRANSFER"}
                    onChange={() => setPaymentMethod("BANK_TRANSFER")}
                    className="mt-1 accent-[var(--primary)]"
                  />
                  <div>
                    <p className="flex items-center gap-2 text-sm font-bold text-ink">
                      <Building2 className="h-4 w-4 text-primary" />
                      {t("paymentBank")}
                    </p>
                    <p className="mt-0.5 text-xs text-ink-muted">
                      {t("paymentBankDesc")}
                    </p>
                  </div>
                </label>
              </div>
            </div>
          </div>

          {/* Right Summary + Voucher + Maison Rewards Points */}
          <div className="lg:sticky lg:top-24 lg:col-span-5">
            <div className="rounded-3xl border border-border bg-surface p-6 shadow-[var(--shadow-card)]">
              <h2 className="font-heading text-lg font-bold text-ink">
                {t("orderSummary")}
              </h2>

              <ul className="mt-4 divide-y divide-border">
                {cart.items.map((item) => (
                  <li key={item.id} className="flex items-center gap-3 py-3">
                    <img
                      src={item.imageUrl}
                      alt={isVi ? item.titleVi : item.titleEn}
                      className="h-14 w-14 shrink-0 rounded-xl bg-bg-subtle object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-ink">
                        {isVi ? item.titleVi : item.titleEn}
                      </p>
                      <p className="text-xs text-ink-muted">
                        × {item.quantity}
                        {item.inscriptionText ? ` · “${item.inscriptionText}”` : ""}
                      </p>
                    </div>
                    <span className="text-sm font-bold text-ink tabular-nums">
                      {formatVnd(item.lineTotalVnd, locale)}
                    </span>
                  </li>
                ))}
              </ul>

              {/* Voucher Input */}
              <div className="mt-4 border-t border-border pt-4">
                {cart.couponCode ? (
                  <div className="flex items-center justify-between rounded-xl bg-[var(--success)]/12 px-3.5 py-2.5 text-xs font-bold text-[var(--success)]">
                    <span className="flex items-center gap-1.5">
                      <Tag className="h-3.5 w-3.5" />
                      {cart.couponCode} (-{formatVnd(cart.discountVnd, locale)})
                    </span>
                    <button
                      type="button"
                      onClick={() => applyCoupon(null)}
                      className="underline"
                    >
                      {tCart("removeCoupon")}
                    </button>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value)}
                      placeholder={tCart("couponPlaceholder")}
                      className="flex-1 rounded-xl border border-border bg-bg px-3 py-2 text-xs text-ink"
                    />
                    <button
                      type="button"
                      onClick={handleApplyCoupon}
                      className="rounded-xl border border-primary bg-primary-soft px-3.5 py-2 text-xs font-bold text-primary hover:bg-primary hover:text-white dark:hover:text-[#18151B]"
                    >
                      {tCart("applyCoupon")}
                    </button>
                  </div>
                )}
                {couponErr && (
                  <p className="mt-1.5 text-xs text-[var(--danger)]">{couponErr}</p>
                )}
              </div>

              {/* Maison Rewards Loyalty Points Redemption */}
              <div className="mt-4 rounded-2xl border border-secondary/70 bg-primary-soft/60 p-4">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-sm font-bold text-ink">
                    <Award className="h-4 w-4 text-primary" />
                    {tRewards("usePointsTitle")}
                  </span>
                  {session?.user && (
                    <span className="rounded-full bg-surface px-2.5 py-0.5 text-xs font-bold text-primary">
                      {loyaltyTier} · {loyaltyBalance} pts
                    </span>
                  )}
                </div>

                {!session?.user ? (
                  <p className="mt-2 text-xs text-ink-muted">
                    {tRewards("loginToEarn")}{" "}
                    <Link
                      href="/auth/signin?next=/checkout"
                      className="font-bold text-primary underline"
                    >
                      {isVi ? "Đăng nhập" : "Sign In"}
                    </Link>
                  </p>
                ) : (
                  <div className="mt-2.5 space-y-2.5">
                    <p className="text-xs text-ink-muted">
                      {tRewards("availablePoints", {
                        points: loyaltyBalance,
                        max: maxUsablePoints,
                      })}
                    </p>
                    {maxUsablePoints > 0 && (
                      <>
                        <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-ink">
                          <input
                            type="checkbox"
                            checked={usePoints}
                            onChange={(e) => {
                              const checked = e.target.checked;
                              setUsePoints(checked);
                              if (checked && pointsInput === 0) {
                                setPointsInput(maxUsablePoints);
                              }
                            }}
                            className="h-4 w-4 accent-[var(--primary)]"
                          />
                          {tRewards("usePointsToggle")}
                        </label>

                        {usePoints && (
                          <div className="flex items-center gap-2">
                            <input
                              type="number"
                              min={0}
                              max={maxUsablePoints}
                              value={pointsInput}
                              onChange={(e) =>
                                setPointsInput(
                                  Math.max(
                                    0,
                                    Math.min(maxUsablePoints, Number(e.target.value) || 0)
                                  )
                                )
                              }
                              aria-label={tRewards("pointsToUse")}
                              className="w-28 rounded-xl border border-border bg-surface px-3 py-1.5 text-sm font-bold text-ink tabular-nums"
                            />
                            <button
                              type="button"
                              onClick={() => setPointsInput(maxUsablePoints)}
                              className="rounded-xl bg-surface px-3 py-1.5 text-xs font-bold text-primary border border-border"
                            >
                              {tRewards("useMax")} ({maxUsablePoints})
                            </button>
                            <span className="ml-auto text-xs font-bold text-primary tabular-nums">
                              -{formatVnd(pointsDiscountVnd, locale)}
                            </span>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                )}
              </div>

              {/* Price Totals */}
              <div className="mt-4 space-y-2 border-t border-border pt-4 text-sm">
                <div className="flex justify-between text-ink-muted">
                  <span>{tCart("subtotal")}</span>
                  <span className="tabular-nums">
                    {formatVnd(merchandiseTotal, locale)}
                  </span>
                </div>
                {cart.discountVnd > 0 && (
                  <div className="flex justify-between font-semibold text-[var(--success)]">
                    <span>{tCart("discount")}</span>
                    <span className="tabular-nums">
                      -{formatVnd(cart.discountVnd, locale)}
                    </span>
                  </div>
                )}
                {pointsDiscountVnd > 0 && (
                  <div className="flex justify-between font-semibold text-primary">
                    <span>
                      {tRewards("pointsDiscountLabel")} ({effectivePointsToUse} pts)
                    </span>
                    <span className="tabular-nums">
                      -{formatVnd(pointsDiscountVnd, locale)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between text-ink-muted">
                  <span>{t("shippingFee")}</span>
                  <span className="tabular-nums">
                    {shippingFeeVnd === 0
                      ? t("freeShipping")
                      : formatVnd(shippingFeeVnd, locale)}
                  </span>
                </div>
                <div className="flex justify-between border-t border-border pt-3 text-lg font-extrabold text-ink">
                  <span>{t("total")}</span>
                  <span
                    data-testid="checkout-total-vnd"
                    className="text-primary tabular-nums"
                  >
                    {formatVnd(finalTotalVnd, locale)}
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-xl bg-gold-soft px-3.5 py-2 text-xs font-bold text-gold-ink">
                  <span className="flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5" />
                    {tRewards("estimatedEarnLabel")}
                  </span>
                  <span className="tabular-nums">+{estimatedPointsEarn} pts</span>
                </div>
              </div>

              {errorMsg && (
                <div
                  role="alert"
                  className="mt-4 flex items-center gap-2 rounded-xl bg-[var(--danger)]/12 px-3.5 py-2.5 text-xs font-semibold text-[var(--danger)]"
                >
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-primary px-6 py-4 text-base font-bold text-white shadow-sm transition-colors hover:bg-primary-hover disabled:opacity-50 dark:text-[#18151B]"
              >
                <span>{submitting ? t("placingOrder") : t("placeOrder")}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
