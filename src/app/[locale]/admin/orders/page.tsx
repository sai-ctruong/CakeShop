"use client";

import { Suspense, useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import {
  Award,
  CakeSlice,
  CheckCircle2,
  FileSpreadsheet,
  Printer,
  Search,
  X,
} from "lucide-react";
import { formatDateVn, formatVnd } from "@/lib/format";
import { ORDER_TRANSITIONS, type AppLocale } from "@/lib/constants";

interface AdminOrderRow {
  id: string;
  orderNumber: string;
  trackingCode: string;
  status: string;
  paymentStatus: string;
  paymentMethod: string;
  deliveryMethod: "DELIVERY" | "PICKUP";
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  recipientName: string;
  recipientPhone: string;
  deliveryAddress: string | null;
  deliveryDate: string;
  deliverySlotLabel: string;
  deliveryNotes: string | null;
  subtotalVnd: number;
  accessoriesFeeVnd: number;
  discountVnd: number;
  pointsRedeemed: number;
  pointsDiscountVnd: number;
  pointsEarned: number;
  shippingFeeVnd: number;
  totalVnd: number;
  paidAmountVnd: number;
  createdAt: string;
  items: Array<{
    id: string;
    titleSnapshotVi: string;
    titleSnapshotEn: string;
    quantity: number;
    unitPriceVnd: number;
    accessoriesPriceVnd: number;
    totalPriceVnd: number;
    inscriptionText: string | null;
  }>;
}

function AdminOrdersInner() {
  const locale = useLocale() as AppLocale;
  const isVi = locale === "vi";
  const tStatus = useTranslations("orderStatus");
  const tPay = useTranslations("paymentStatus");
  const searchParams = useSearchParams();

  const [orders, setOrders] = useState<AdminOrderRow[]>([]);
  const [query, setQuery] = useState(searchParams.get("q") || "");
  const [statusFilter, setStatusFilter] = useState("");
  const [selected, setSelected] = useState<AdminOrderRow | null>(null);
  const [printOrder, setPrintOrder] = useState<AdminOrderRow | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const loadOrders = async (q = query, st = statusFilter) => {
    setLoading(true);
    const sp = new URLSearchParams();
    if (q.trim()) sp.set("q", q.trim());
    if (st) sp.set("status", st);
    const res = await fetch(`/api/admin/orders?${sp.toString()}`, {
      cache: "no-store",
    });
    if (res.ok) {
      const data = await res.json();
      setOrders(data.orders ?? []);
      if (selected) {
        const refreshed = (data.orders as AdminOrderRow[]).find(
          (o) => o.id === selected.id
        );
        if (refreshed) setSelected(refreshed);
      }
    }
    setLoading(false);
  };

  useEffect(() => {
    loadOrders();
  }, []);

  const updateOrderStatus = async (orderId: string, toStatus: string) => {
    setFeedback(null);
    const res = await fetch(`/api/admin/orders/${orderId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "UPDATE_STATUS", toStatus }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) {
      const pts = data.loyaltyResult?.points ?? 0;
      setFeedback(
        pts > 0
          ? isVi
            ? `Đã cập nhật trạng thái và cộng +${pts} điểm Maison Rewards cho khách!`
            : `Status updated and awarded +${pts} Maison Rewards points!`
          : isVi
          ? "Đã cập nhật trạng thái đơn hàng."
          : "Order status updated."
      );
      await loadOrders();
    } else {
      setFeedback(data.error || "Failed");
    }
  };

  const updatePaymentStatus = async (
    orderId: string,
    paymentStatus: "PAID" | "REFUNDED"
  ) => {
    setFeedback(null);
    const res = await fetch(`/api/admin/orders/${orderId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "UPDATE_PAYMENT", paymentStatus }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) {
      const pts = data.loyaltyResult?.points ?? 0;
      setFeedback(
        pts > 0
          ? isVi
            ? `Đã xác nhận thanh toán và cộng +${pts} điểm Maison Rewards!`
            : `Payment verified and awarded +${pts} Maison Rewards points!`
          : isVi
          ? "Đã cập nhật trạng thái thanh toán."
          : "Payment status updated."
      );
      await loadOrders();
    } else {
      setFeedback(data.error || "Failed");
    }
  };

  const allowedNext = selected ? ORDER_TRANSITIONS[selected.status] ?? [] : [];

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-extrabold text-ink">
            {isVi ? "Quản lý Đơn hàng" : "Order Management"}
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            {isVi
              ? "Xác nhận đơn, cập nhật trạng thái, xác nhận thanh toán, in phiếu đặt hàng và xuất Excel."
              : "Confirm orders, update status, verify payments, print order slips, and export to Excel."}
          </p>
        </div>

        <button
          type="button"
          onClick={() => window.location.assign("/api/admin/export?type=orders")}
          className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2.5 text-xs font-bold text-white hover:bg-primary-hover dark:text-[#18151B]"
        >
          <FileSpreadsheet className="h-4 w-4" />
          {isVi ? "Xuất Excel (.xlsx)" : "Export Excel (.xlsx)"}
        </button>
      </div>

      {/* Filter Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          loadOrders(query, statusFilter);
        }}
        className="no-print flex flex-wrap gap-2.5"
      >
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              isVi ? "Tìm mã đơn, tên khách, SĐT..." : "Search order code, customer, phone..."
            }
            className="w-full rounded-xl border border-border bg-surface py-2.5 pl-10 pr-4 text-sm text-ink"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            loadOrders(query, e.target.value);
          }}
          className="rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-ink"
        >
          <option value="">{isVi ? "Tất cả trạng thái" : "All statuses"}</option>
          <option value="PENDING_CONFIRMATION">{tStatus("PENDING_CONFIRMATION")}</option>
          <option value="CONFIRMED">{tStatus("CONFIRMED")}</option>
          <option value="IN_PRODUCTION">{tStatus("IN_PRODUCTION")}</option>
          <option value="OUT_FOR_DELIVERY">{tStatus("OUT_FOR_DELIVERY")}</option>
          <option value="COMPLETED">{tStatus("COMPLETED")}</option>
          <option value="CANCELLED">{tStatus("CANCELLED")}</option>
        </select>
        <button
          type="submit"
          className="rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-white dark:text-[#18151B]"
        >
          {isVi ? "Lọc" : "Filter"}
        </button>
      </form>

      {feedback && (
        <div className="no-print rounded-2xl border border-primary/40 bg-primary-soft px-4 py-3 text-sm font-bold text-primary">
          {feedback}
        </div>
      )}

      {/* Orders Table */}
      <div className="no-print rounded-3xl border border-border bg-surface p-5 shadow-[var(--shadow-card)]">
        {loading ? (
          <p className="py-8 text-center text-sm text-ink-muted">Loading...</p>
        ) : orders.length === 0 ? (
          <p className="py-8 text-center text-sm text-ink-muted">
            {isVi ? "Chưa có đơn hàng phù hợp." : "No matching orders."}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border text-xs font-bold text-ink-muted">
                <tr>
                  <th className="py-2.5 pr-4">{isVi ? "Mã đơn" : "Order"}</th>
                  <th className="py-2.5 pr-4">{isVi ? "Khách hàng" : "Customer"}</th>
                  <th className="py-2.5 pr-4">{isVi ? "Ngày nhận" : "Delivery"}</th>
                  <th className="py-2.5 pr-4">{isVi ? "Trạng thái" : "Status"}</th>
                  <th className="py-2.5 pr-4 text-right">{isVi ? "Tổng tiền" : "Total"}</th>
                  <th className="py-2.5 text-right">{isVi ? "Thao tác" : "Actions"}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {orders.map((o) => (
                  <tr
                    key={o.id}
                    className={selected?.id === o.id ? "bg-primary-soft/50" : ""}
                  >
                    <td className="py-3 pr-4">
                      <p className="font-bold text-ink">{o.orderNumber}</p>
                      <p className="text-xs text-ink-muted">{o.paymentMethod}</p>
                    </td>
                    <td className="py-3 pr-4">
                      <p className="font-semibold text-ink">{o.customerName}</p>
                      <p className="text-xs text-ink-muted">{o.customerPhone}</p>
                    </td>
                    <td className="py-3 pr-4 text-xs text-ink-muted">
                      {o.deliveryDate}
                      <br />
                      {o.deliverySlotLabel}
                    </td>
                    <td className="py-3 pr-4">
                      <span className="inline-block rounded-full bg-primary-soft px-2.5 py-0.5 text-xs font-bold text-primary">
                        {tStatus(o.status as "PENDING_CONFIRMATION")}
                      </span>
                      <div className="mt-1 text-xs text-ink-muted">
                        {tPay(o.paymentStatus as "UNPAID")}
                        {o.pointsEarned > 0 ? ` · +${o.pointsEarned} pts` : ""}
                      </div>
                    </td>
                    <td className="py-3 pr-4 text-right font-extrabold text-ink tabular-nums">
                      {formatVnd(o.totalVnd, locale)}
                    </td>
                    <td className="py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSelected(o)}
                          className="rounded-full border border-border bg-bg px-3 py-1.5 text-xs font-bold text-ink hover:border-primary hover:text-primary"
                        >
                          {isVi ? "Xử lý" : "Manage"}
                        </button>
                        <button
                          type="button"
                          onClick={() => setPrintOrder(o)}
                          aria-label="Print order slip"
                          className="inline-flex items-center gap-1 rounded-full border border-border bg-bg px-3 py-1.5 text-xs font-bold text-ink hover:border-primary hover:text-primary"
                        >
                          <Printer className="h-3.5 w-3.5" />
                          <span>{isVi ? "In phiếu" : "Slip"}</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Selected Order Management Panel */}
      {selected && (
        <div className="no-print rounded-3xl border border-primary/40 bg-surface p-6 shadow-[var(--shadow-card)]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
            <div>
              <h2 className="font-heading text-xl font-extrabold text-ink">
                #{selected.orderNumber}
              </h2>
              <p className="text-xs text-ink-muted">
                {selected.customerName} · {selected.customerPhone} ·{" "}
                {selected.customerEmail}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPrintOrder(selected)}
                className="inline-flex items-center gap-1.5 rounded-full border border-primary bg-primary-soft px-4 py-2 text-xs font-bold text-primary"
              >
                <Printer className="h-3.5 w-3.5" />
                {isVi ? "In / Lưu PDF phiếu đơn" : "Print / PDF Slip"}
              </button>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-border text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="mt-5 grid gap-6 lg:grid-cols-2">
            <div>
              <p className="text-xs font-bold uppercase text-ink-muted">
                {isVi ? "Sản phẩm trong đơn" : "Order Items"}
              </p>
              <ul className="mt-2.5 space-y-2 text-sm">
                {selected.items.map((it) => (
                  <li
                    key={it.id}
                    className="flex justify-between rounded-xl bg-bg p-3"
                  >
                    <div>
                      <p className="font-bold text-ink">
                        {isVi ? it.titleSnapshotVi : it.titleSnapshotEn} ×{" "}
                        {it.quantity}
                      </p>
                      {it.inscriptionText && (
                        <p className="text-xs text-primary">
                          “{it.inscriptionText}”
                        </p>
                      )}
                    </div>
                    <span className="font-bold text-ink tabular-nums">
                      {formatVnd(it.totalPriceVnd, locale)}
                    </span>
                  </li>
                ))}
              </ul>
              {selected.deliveryAddress && (
                <p className="mt-3 text-xs text-ink-muted">
                  <strong>{isVi ? "Địa chỉ:" : "Address:"}</strong>{" "}
                  {selected.deliveryAddress}
                </p>
              )}
              {selected.deliveryNotes && (
                <p className="mt-1 text-xs text-ink-muted">
                  <strong>{isVi ? "Ghi chú:" : "Notes:"}</strong>{" "}
                  {selected.deliveryNotes}
                </p>
              )}
            </div>

            <div className="space-y-4">
              <div>
                <p className="text-xs font-bold uppercase text-ink-muted">
                  {isVi ? "Chuyển trạng thái đơn hàng" : "Update Order Status"}
                </p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {allowedNext.length === 0 ? (
                    <span className="text-xs text-ink-muted">
                      {isVi ? "Đơn hàng đã kết thúc." : "Order is finalized."}
                    </span>
                  ) : (
                    allowedNext.map((nextSt) => (
                      <button
                        key={nextSt}
                        type="button"
                        onClick={() => updateOrderStatus(selected.id, nextSt)}
                        className={`rounded-full px-4 py-2 text-xs font-bold transition-colors ${
                          nextSt === "CANCELLED"
                            ? "border border-[var(--danger)]/40 text-[var(--danger)] hover:bg-[var(--danger)]/10"
                            : "bg-primary text-white hover:bg-primary-hover dark:text-[#18151B]"
                        }`}
                      >
                        → {tStatus(nextSt as "CONFIRMED")}
                      </button>
                    ))
                  )}
                </div>
              </div>

              <div className="border-t border-border pt-4">
                <p className="text-xs font-bold uppercase text-ink-muted">
                  {isVi ? "Thanh toán & Tích điểm Maison Rewards" : "Payment & Loyalty"}
                </p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {selected.paymentStatus !== "PAID" && (
                    <button
                      type="button"
                      onClick={() => updatePaymentStatus(selected.id, "PAID")}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[var(--success)] px-4 py-2 text-xs font-bold text-white"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {isVi ? "Xác nhận đã thanh toán" : "Mark as Paid"}
                    </button>
                  )}
                  {selected.paymentStatus === "PAID" && (
                    <button
                      type="button"
                      onClick={() => updatePaymentStatus(selected.id, "REFUNDED")}
                      className="rounded-full border border-[var(--danger)]/40 px-4 py-2 text-xs font-bold text-[var(--danger)]"
                    >
                      {isVi ? "Đánh dấu hoàn tiền" : "Mark Refunded"}
                    </button>
                  )}
                </div>
                {selected.pointsEarned > 0 && (
                  <p className="mt-2 flex items-center gap-1 text-xs font-bold text-gold-ink">
                    <Award className="h-3.5 w-3.5" />
                    {isVi
                      ? `Đã tích +${selected.pointsEarned} điểm Maison Rewards cho khách hàng.`
                      : `Awarded +${selected.pointsEarned} Maison Rewards points.`}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Printable Order Slip Modal (Section 15: Print / Save PDF) */}
      {printOrder && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-ink/50 p-4 print:static print:bg-white print:p-0">
          <div className="print-slip max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-border bg-white p-8 text-[#29252A] shadow-2xl print:max-h-none print:rounded-none print:border-0 print:shadow-none">
            <div className="no-print mb-5 flex items-center justify-between border-b border-gray-200 pb-3">
              <span className="text-xs font-bold uppercase text-gray-500">
                {isVi ? "Xem trước phiếu đặt hàng (In / Lưu PDF)" : "Order Slip Print Preview"}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#D94B75] px-4 py-2 text-xs font-bold text-white"
                >
                  <Printer className="h-3.5 w-3.5" />
                  {isVi ? "In / Lưu PDF" : "Print / Save PDF"}
                </button>
                <button
                  type="button"
                  onClick={() => setPrintOrder(null)}
                  className="rounded-full border border-gray-300 px-3 py-2 text-xs font-bold text-gray-700"
                >
                  {isVi ? "Đóng" : "Close"}
                </button>
              </div>
            </div>

            {/* Official Printable Slip Content */}
            <div className="flex items-start justify-between border-b-2 border-[#D94B75] pb-4">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#D94B75] text-white">
                  <CakeSlice className="h-6 w-6" />
                </span>
                <div>
                  <h2 className="text-xl font-extrabold text-[#29252A]">
                    MAISON DE CAKE
                  </h2>
                  <p className="text-xs text-gray-600">
                    42 Xuân Thủy, Thảo Điền, TP. Thủ Đức, TP.HCM · 028 3822 6868
                  </p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-sm font-extrabold uppercase text-[#D94B75]">
                  {isVi ? "PHIẾU ĐẶT HÀNG" : "ORDER SLIP"}
                </p>
                <p className="text-xs font-bold text-gray-800">
                  #{printOrder.orderNumber}
                </p>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-4 text-xs">
              <div className="space-y-1">
                <p className="font-bold uppercase text-gray-500">
                  {isVi ? "Thông tin khách hàng" : "Customer"}
                </p>
                <p className="font-bold text-gray-900">{printOrder.customerName}</p>
                <p>{printOrder.customerPhone} · {printOrder.customerEmail}</p>
                <p>
                  {printOrder.deliveryMethod === "PICKUP"
                    ? isVi
                      ? "Nhận tại cửa hàng"
                      : "Store Pickup"
                    : printOrder.deliveryAddress}
                </p>
              </div>
              <div className="space-y-1 text-right">
                <p className="font-bold uppercase text-gray-500">
                  {isVi ? "Lịch nhận bánh" : "Schedule"}
                </p>
                <p className="font-bold text-gray-900">
                  {formatDateVn(printOrder.deliveryDate, locale)}
                </p>
                <p>{printOrder.deliverySlotLabel}</p>
                <p>
                  {printOrder.paymentMethod} · {tPay(printOrder.paymentStatus as "UNPAID")}
                </p>
              </div>
            </div>

            <table className="mt-6 w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-y border-gray-300 bg-[#FFF0F4]">
                  <th className="py-2.5 pl-2 font-bold">
                    {isVi ? "Sản phẩm" : "Item"}
                  </th>
                  <th className="py-2.5 text-center font-bold">SL</th>
                  <th className="py-2.5 text-right font-bold">
                    {isVi ? "Đơn giá" : "Unit Price"}
                  </th>
                  <th className="py-2.5 pr-2 text-right font-bold">
                    {isVi ? "Thành tiền" : "Amount"}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {printOrder.items.map((it) => (
                  <tr key={it.id}>
                    <td className="py-2.5 pl-2">
                      <p className="font-bold text-gray-900">
                        {isVi ? it.titleSnapshotVi : it.titleSnapshotEn}
                      </p>
                      {it.inscriptionText && (
                        <p className="text-[11px] text-[#D94B75]">
                          {isVi ? "Chữ trên bánh" : "Message"}: “{it.inscriptionText}”
                        </p>
                      )}
                    </td>
                    <td className="py-2.5 text-center tabular-nums">
                      {it.quantity}
                    </td>
                    <td className="py-2.5 text-right tabular-nums">
                      {formatVnd(it.unitPriceVnd + it.accessoriesPriceVnd, locale)}
                    </td>
                    <td className="py-2.5 pr-2 text-right font-bold tabular-nums">
                      {formatVnd(it.totalPriceVnd, locale)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="mt-4 ml-auto w-full max-w-xs space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span>{isVi ? "Tiền hàng:" : "Subtotal:"}</span>
                <span className="tabular-nums">
                  {formatVnd(printOrder.subtotalVnd + printOrder.accessoriesFeeVnd, locale)}
                </span>
              </div>
              {printOrder.discountVnd > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>{isVi ? "Giảm voucher:" : "Voucher:"}</span>
                  <span>-{formatVnd(printOrder.discountVnd, locale)}</span>
                </div>
              )}
              {printOrder.pointsDiscountVnd > 0 && (
                <div className="flex justify-between text-[#D94B75]">
                  <span>Maison Rewards ({printOrder.pointsRedeemed} pts):</span>
                  <span>-{formatVnd(printOrder.pointsDiscountVnd, locale)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>{isVi ? "Phí giao hàng:" : "Delivery fee:"}</span>
                <span>{formatVnd(printOrder.shippingFeeVnd, locale)}</span>
              </div>
              <div className="flex justify-between border-t-2 border-[#29252A] pt-2 text-sm font-extrabold text-[#29252A]">
                <span>{isVi ? "TỔNG CỘNG:" : "TOTAL:"}</span>
                <span className="tabular-nums">
                  {formatVnd(printOrder.totalVnd, locale)}
                </span>
              </div>
            </div>

            <div className="mt-8 border-t border-dashed border-gray-300 pt-4 text-[11px] italic text-gray-500">
              {isVi
                ? "Lưu ý: Đây là phiếu xác nhận đặt hàng nội bộ của Maison de Cake, không thay thế hóa đơn giá trị gia tăng (VAT) điện tử hợp lệ."
                : "Note: This document is an internal order confirmation slip and does not constitute a statutory VAT tax invoice."}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AdminOrdersPage() {
  return (
    <Suspense fallback={<div className="py-12 text-sm text-ink-muted">Loading...</div>}>
      <AdminOrdersInner />
    </Suspense>
  );
}
