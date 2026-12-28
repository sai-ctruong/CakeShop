"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  Award,
  ClipboardList,
  Clock,
  DollarSign,
  FileSpreadsheet,
  RefreshCw,
  Users,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { formatVnd } from "@/lib/format";
import type { AppLocale } from "@/lib/constants";

interface OverviewData {
  today: string;
  kpis: {
    totalOrders: number;
    pendingConfirmation: number;
    paidRevenueVnd: number;
    totalCustomers: number;
    activeLoyaltyPoints: number;
    loyaltyMembersCount: number;
  };
  revenueSeries: Array<{ date: string; revenueVnd: number }>;
  topProducts: Array<{
    productId: string | null;
    titleVi: string;
    titleEn: string;
    quantity: number;
    revenueVnd: number;
  }>;
  recentOrders: Array<{
    id: string;
    orderNumber: string;
    customerName: string;
    deliveryDate: string;
    deliverySlotLabel: string;
    status: string;
    paymentStatus: string;
    totalVnd: number;
  }>;
}

export default function AdminOverviewPage() {
  const locale = useLocale() as AppLocale;
  const isVi = locale === "vi";
  const tStatus = useTranslations("orderStatus");
  const tPay = useTranslations("paymentStatus");

  const [data, setData] = useState<OverviewData | null>(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    const res = await fetch("/api/admin/overview", { cache: "no-store" });
    if (res.ok) setData(await res.json());
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  if (loading || !data) {
    return (
      <div className="py-12 text-sm text-ink-muted">
        {isVi ? "Đang tải tổng quan..." : "Loading overview..."}
      </div>
    );
  }

  const maxRev = Math.max(1, ...data.revenueSeries.map((r) => r.revenueVnd));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-extrabold text-ink sm:text-3xl">
            {isVi ? "Tổng quan cửa hàng" : "Bakery Overview"}
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            {isVi
              ? `Ngày ${data.today} (Asia/Ho_Chi_Minh) · Dữ liệu trực tiếp từ PostgreSQL`
              : `Date ${data.today} (Asia/Ho_Chi_Minh) · Live PostgreSQL data`}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={load}
            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-4 py-2 text-xs font-bold text-ink hover:border-primary"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            {isVi ? "Làm mới" : "Refresh"}
          </button>
          <Link
            href="/admin/reports"
            className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-xs font-bold text-white hover:bg-primary-hover dark:text-[#18151B]"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            {isVi ? "Báo cáo & Xuất Excel" : "Reports & Excel"}
          </Link>
        </div>
      </div>

      {/* 4 Core KPI Cards (Section 14) + Loyalty stat */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-border bg-surface p-5 shadow-[var(--shadow-card)]">
          <div className="flex items-center justify-between text-xs font-bold text-ink-muted">
            <span>{isVi ? "Tổng đơn hàng" : "Total Orders"}</span>
            <ClipboardList className="h-4 w-4 text-primary" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-ink tabular-nums">
            {data.kpis.totalOrders}
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-surface p-5 shadow-[var(--shadow-card)]">
          <div className="flex items-center justify-between text-xs font-bold text-ink-muted">
            <span>{isVi ? "Chờ xác nhận" : "Pending"}</span>
            <Clock className="h-4 w-4 text-[var(--warning)]" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-primary tabular-nums">
            {data.kpis.pendingConfirmation}
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-surface p-5 shadow-[var(--shadow-card)]">
          <div className="flex items-center justify-between text-xs font-bold text-ink-muted">
            <span>{isVi ? "Doanh thu đã thanh toán" : "Paid Revenue"}</span>
            <DollarSign className="h-4 w-4 text-[var(--success)]" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-ink tabular-nums sm:text-3xl">
            {formatVnd(data.kpis.paidRevenueVnd, locale)}
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-surface p-5 shadow-[var(--shadow-card)]">
          <div className="flex items-center justify-between text-xs font-bold text-ink-muted">
            <span>{isVi ? "Khách hàng" : "Customers"}</span>
            <Users className="h-4 w-4 text-primary" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-ink tabular-nums">
            {data.kpis.totalCustomers}
          </p>
          <p className="mt-1 flex items-center gap-1 text-xs font-semibold text-gold-ink">
            <Award className="h-3.5 w-3.5" />
            {data.kpis.activeLoyaltyPoints.toLocaleString("vi-VN")} pts
          </p>
        </div>
      </div>

      {/* Revenue Chart + Top Selling Cakes */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-3xl border border-border bg-surface p-6 shadow-[var(--shadow-card)] lg:col-span-7">
          <div className="flex items-center justify-between">
            <h2 className="font-heading text-base font-bold text-ink">
              {isVi
                ? "Doanh thu đã thanh toán (14 ngày gần nhất)"
                : "Paid Revenue (Last 14 Days)"}
            </h2>
            <span className="text-xs font-semibold text-ink-muted">VND</span>
          </div>
          <div className="mt-5 h-52 w-full">
            <svg viewBox="0 0 700 200" className="h-full w-full">
              {[0, 50, 100, 150].map((y) => (
                <line
                  key={y}
                  x1="0"
                  y1={y + 10}
                  x2="700"
                  y2={y + 10}
                  stroke="var(--border)"
                  strokeWidth="1"
                />
              ))}
              {data.revenueSeries.map((pt, idx) => {
                const barW = 30;
                const gap = 50;
                const x = idx * gap + 10;
                const h = Math.max(4, Math.round((pt.revenueVnd / maxRev) * 150));
                const y = 160 - h;
                return (
                  <g key={pt.date}>
                    <rect
                      x={x}
                      y={y}
                      width={barW}
                      height={h}
                      rx="6"
                      fill={pt.revenueVnd > 0 ? "var(--primary)" : "var(--border)"}
                    >
                      <title>{`${pt.date}: ${formatVnd(pt.revenueVnd, locale)}`}</title>
                    </rect>
                    {idx % 2 === 0 && (
                      <text
                        x={x + barW / 2}
                        y="186"
                        textAnchor="middle"
                        fontSize="11"
                        fill="var(--ink-muted)"
                      >
                        {pt.date.slice(5)}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        <div className="rounded-3xl border border-border bg-surface p-6 shadow-[var(--shadow-card)] lg:col-span-5">
          <h2 className="font-heading text-base font-bold text-ink">
            {isVi ? "Sản phẩm bán chạy" : "Top Selling Cakes"}
          </h2>
          {data.topProducts.length === 0 ? (
            <p className="mt-4 text-sm text-ink-muted">
              {isVi ? "Chưa có dữ liệu đơn hàng." : "No sales data yet."}
            </p>
          ) : (
            <ul className="mt-4 space-y-3">
              {data.topProducts.map((tp, idx) => (
                <li
                  key={`${tp.titleVi}-${idx}`}
                  className="flex items-center justify-between gap-2 rounded-xl bg-bg px-3.5 py-2.5 text-sm"
                >
                  <div className="min-w-0">
                    <p className="truncate font-bold text-ink">
                      {isVi ? tp.titleVi : tp.titleEn}
                    </p>
                    <p className="text-xs text-ink-muted">
                      {tp.quantity} {isVi ? "chiếc" : "cakes"}
                    </p>
                  </div>
                  <span className="shrink-0 font-bold text-primary tabular-nums">
                    {formatVnd(tp.revenueVnd, locale)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Recent Orders */}
      <div className="rounded-3xl border border-border bg-surface p-6 shadow-[var(--shadow-card)]">
        <div className="flex items-center justify-between">
          <h2 className="font-heading text-base font-bold text-ink">
            {isVi ? "Đơn hàng gần đây" : "Recent Orders"}
          </h2>
          <Link
            href="/admin/orders"
            className="text-xs font-bold text-primary hover:underline"
          >
            {isVi ? "Xem tất cả →" : "View all →"}
          </Link>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border text-xs font-bold text-ink-muted">
              <tr>
                <th className="py-2.5 pr-4">{isVi ? "Mã đơn" : "Order"}</th>
                <th className="py-2.5 pr-4">{isVi ? "Khách hàng" : "Customer"}</th>
                <th className="py-2.5 pr-4">{isVi ? "Lịch nhận" : "Schedule"}</th>
                <th className="py-2.5 pr-4">{isVi ? "Trạng thái" : "Status"}</th>
                <th className="py-2.5 text-right">{isVi ? "Tổng tiền" : "Total"}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {data.recentOrders.map((o) => (
                <tr key={o.id}>
                  <td className="py-3 pr-4 font-bold text-ink">
                    <Link
                      href={`/admin/orders?q=${o.orderNumber}`}
                      className="hover:text-primary"
                    >
                      {o.orderNumber}
                    </Link>
                  </td>
                  <td className="py-3 pr-4 text-ink-muted">{o.customerName}</td>
                  <td className="py-3 pr-4 text-xs text-ink-muted">
                    {o.deliveryDate} · {o.deliverySlotLabel}
                  </td>
                  <td className="py-3 pr-4">
                    <span className="rounded-full bg-primary-soft px-2.5 py-0.5 text-xs font-bold text-primary">
                      {tStatus(o.status as "PENDING_CONFIRMATION")}
                    </span>{" "}
                    <span className="text-xs text-ink-muted">
                      ({tPay(o.paymentStatus as "UNPAID")})
                    </span>
                  </td>
                  <td className="py-3 text-right font-extrabold text-ink tabular-nums">
                    {formatVnd(o.totalVnd, locale)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
