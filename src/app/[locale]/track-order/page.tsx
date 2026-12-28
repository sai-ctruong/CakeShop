"use client";

import { Suspense, useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { Award, Check, Clock, Search } from "lucide-react";
import { formatDateTimeVn, formatDateVn, formatVnd } from "@/lib/format";
import type { AppLocale } from "@/lib/constants";

interface TrackedOrder {
  orderNumber: string;
  trackingCode: string;
  status: string;
  paymentStatus: string;
  paymentMethod: string;
  deliveryMethod: "DELIVERY" | "PICKUP";
  recipientName: string;
  recipientPhone: string;
  deliveryAddress: string | null;
  deliveryDate: string;
  deliverySlotLabel: string;
  subtotalVnd: number;
  accessoriesFeeVnd: number;
  discountVnd: number;
  pointsRedeemed: number;
  pointsDiscountVnd: number;
  pointsEarned: number;
  shippingFeeVnd: number;
  totalVnd: number;
  cancellationReason: string | null;
  items: Array<{
    id: string;
    titleSnapshotVi: string;
    titleSnapshotEn: string;
    quantity: number;
    totalPriceVnd: number;
    inscriptionText: string | null;
  }>;
  statusHistory: Array<{
    id: string;
    toStatus: string;
    note: string | null;
    createdAt: string;
  }>;
}

const PROGRESS_STEPS = [
  "PENDING_CONFIRMATION",
  "CONFIRMED",
  "IN_PRODUCTION",
  "OUT_FOR_DELIVERY",
  "COMPLETED",
] as const;

function TrackOrderInner() {
  const locale = useLocale() as AppLocale;
  const isVi = locale === "vi";
  const t = useTranslations("tracking");
  const tStatus = useTranslations("orderStatus");
  const tPay = useTranslations("paymentStatus");
  const searchParams = useSearchParams();

  const [code, setCode] = useState(searchParams.get("code") || "");
  const [contact, setContact] = useState("");
  const [order, setOrder] = useState<TrackedOrder | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const performSearch = async (orderCode: string, contactValue: string) => {
    if (!orderCode.trim()) return;
    setLoading(true);
    setError(null);
    const sp = new URLSearchParams({ code: orderCode.trim() });
    if (contactValue.trim()) sp.set("contact", contactValue.trim());

    const res = await fetch(`/api/orders/track?${sp.toString()}`, {
      cache: "no-store",
    });
    const data = await res.json().catch(() => ({}));
    setLoading(false);

    if (!res.ok) {
      setOrder(null);
      setError(data.error || t("notFound"));
      return;
    }
    setOrder(data.order);
  };

  useEffect(() => {
    const initialCode = searchParams.get("code");
    if (initialCode) {
      setCode(initialCode);
      performSearch(initialCode, "");
    }
  }, [searchParams]);

  const activeStepIndex = (status: string) => {
    if (status === "CANCELLED") return -1;
    if (status === "READY_FOR_PICKUP" || status === "DELIVERED") return 3;
    return PROGRESS_STEPS.indexOf(status as (typeof PROGRESS_STEPS)[number]);
  };

  return (
    <div className="bg-bg py-10 sm:py-14">
      <div className="mx-auto max-w-4xl px-4 sm:px-6">
        <h1 className="font-heading text-3xl font-extrabold text-ink sm:text-4xl">
          {t("title")}
        </h1>
        <p className="mt-2 text-[15px] text-ink-muted">{t("subtitle")}</p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            performSearch(code, contact);
          }}
          className="mt-6 grid grid-cols-1 gap-3.5 rounded-3xl border border-border bg-surface p-5 shadow-[var(--shadow-card)] sm:grid-cols-12"
        >
          <div className="sm:col-span-5">
            <label className="text-xs font-bold text-ink-muted">
              {t("orderCodeLabel")}
            </label>
            <input
              type="text"
              required
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="MDC-..."
              className="mt-1.5 w-full rounded-xl border border-border bg-bg px-3.5 py-2.5 text-sm text-ink focus:border-primary focus:outline-none"
            />
          </div>
          <div className="sm:col-span-5">
            <label className="text-xs font-bold text-ink-muted">
              {t("contactLabel")}
            </label>
            <input
              type="text"
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              placeholder="email@domain.com / 09..."
              className="mt-1.5 w-full rounded-xl border border-border bg-bg px-3.5 py-2.5 text-sm text-ink focus:border-primary focus:outline-none"
            />
          </div>
          <div className="flex items-end sm:col-span-2">
            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-primary py-2.5 text-sm font-bold text-white hover:bg-primary-hover dark:text-[#18151B]"
            >
              <Search className="h-4 w-4" />
              <span>{t("searchBtn")}</span>
            </button>
          </div>
        </form>

        {error && (
          <div
            role="alert"
            className="mt-5 rounded-2xl border border-[var(--danger)]/40 bg-[var(--danger)]/10 p-4 text-sm font-semibold text-[var(--danger)]"
          >
            {error}
          </div>
        )}

        {order && (
          <div className="mt-6 space-y-5 rounded-3xl border border-border bg-surface p-6 shadow-[var(--shadow-card)] sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-5">
              <div>
                <p className="text-xs font-semibold text-ink-muted">
                  {order.trackingCode}
                </p>
                <h2 className="font-heading text-2xl font-extrabold text-ink">
                  #{order.orderNumber}
                </h2>
              </div>
              <div className="flex flex-wrap gap-2">
                <span className="rounded-full bg-primary-soft px-3.5 py-1 text-xs font-bold text-primary">
                  {tStatus(order.status as "PENDING_CONFIRMATION")}
                </span>
                <span className="rounded-full bg-bg-subtle px-3.5 py-1 text-xs font-bold text-ink-muted">
                  {tPay(order.paymentStatus as "UNPAID")}
                </span>
                {order.pointsEarned > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-gold-soft px-3.5 py-1 text-xs font-bold text-gold-ink">
                    <Award className="h-3.5 w-3.5" />+{order.pointsEarned} pts
                  </span>
                )}
              </div>
            </div>

            {/* Visual Stepper */}
            {order.status !== "CANCELLED" ? (
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
                {PROGRESS_STEPS.map((st, idx) => {
                  const reached = activeStepIndex(order.status) >= idx;
                  return (
                    <div
                      key={st}
                      className={`rounded-2xl border p-3 text-center text-xs font-bold ${
                        reached
                          ? "border-primary bg-primary-soft text-primary"
                          : "border-border bg-bg text-ink-muted"
                      }`}
                    >
                      <span
                        className={`mx-auto mb-1.5 flex h-6 w-6 items-center justify-center rounded-full ${
                          reached
                            ? "bg-primary text-white dark:text-[#18151B]"
                            : "bg-surface text-ink-muted"
                        }`}
                      >
                        {reached ? <Check className="h-3.5 w-3.5" /> : idx + 1}
                      </span>
                      {tStatus(st)}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="rounded-2xl bg-[var(--danger)]/10 p-4 text-sm font-semibold text-[var(--danger)]">
                {isVi ? "Đơn hàng đã hủy" : "Order cancelled"}
                {order.cancellationReason ? ` — ${order.cancellationReason}` : ""}
              </div>
            )}

            {/* Schedule & Items */}
            <div className="grid gap-5 border-t border-border pt-5 sm:grid-cols-2">
              <div className="space-y-1.5 text-sm">
                <p className="font-bold text-ink">
                  {isVi ? "Thông tin nhận bánh" : "Delivery Details"}
                </p>
                <p className="text-ink-muted">
                  {order.recipientName} · {order.recipientPhone}
                </p>
                <p className="text-ink-muted">
                  {formatDateVn(order.deliveryDate, locale)} ·{" "}
                  {order.deliverySlotLabel}
                </p>
                {order.deliveryAddress && (
                  <p className="text-ink-muted">{order.deliveryAddress}</p>
                )}
              </div>

              <div className="space-y-1.5 text-sm">
                <p className="font-bold text-ink">
                  {isVi ? "Chi tiết thanh toán" : "Payment Breakdown"}
                </p>
                {order.items.map((it) => (
                  <div key={it.id} className="flex justify-between">
                    <span className="text-ink-muted">
                      {isVi ? it.titleSnapshotVi : it.titleSnapshotEn} × {it.quantity}
                    </span>
                    <span className="font-semibold text-ink tabular-nums">
                      {formatVnd(it.totalPriceVnd, locale)}
                    </span>
                  </div>
                ))}
                {order.discountVnd > 0 && (
                  <div className="flex justify-between text-[var(--success)]">
                    <span>{isVi ? "Voucher" : "Voucher"}</span>
                    <span>-{formatVnd(order.discountVnd, locale)}</span>
                  </div>
                )}
                {order.pointsDiscountVnd > 0 && (
                  <div className="flex justify-between text-primary">
                    <span>
                      Maison Rewards ({order.pointsRedeemed} pts)
                    </span>
                    <span>-{formatVnd(order.pointsDiscountVnd, locale)}</span>
                  </div>
                )}
                <div className="flex justify-between border-t border-border pt-2 text-base font-extrabold text-primary">
                  <span>{isVi ? "Tổng cộng" : "Total"}</span>
                  <span className="tabular-nums">
                    {formatVnd(order.totalVnd, locale)}
                  </span>
                </div>
              </div>
            </div>

            {/* History Timeline */}
            {order.statusHistory.length > 0 && (
              <div className="border-t border-border pt-5">
                <h3 className="text-sm font-bold text-ink">{t("timelineTitle")}</h3>
                <ul className="mt-3 space-y-2 text-xs text-ink-muted">
                  {order.statusHistory.map((h) => (
                    <li key={h.id} className="flex items-center gap-2">
                      <Clock className="h-3.5 w-3.5 text-primary" />
                      <span className="font-semibold text-ink">
                        {tStatus(h.toStatus as "PENDING_CONFIRMATION")}
                      </span>
                      <span>· {formatDateTimeVn(h.createdAt, locale)}</span>
                      {h.note && <span>— {h.note}</span>}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default function TrackOrderPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-4xl px-4 py-14 text-center text-ink-muted">
          Loading...
        </div>
      }
    >
      <TrackOrderInner />
    </Suspense>
  );
}
