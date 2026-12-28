"use client";

import { useEffect, useState } from "react";
import { useLocale } from "next-intl";
import {
  Award,
  BarChart3,
  Download,
  FileSpreadsheet,
  Filter,
  TrendingUp,
} from "lucide-react";
import { formatVnd } from "@/lib/format";
import { addDaysToYmd, getVietnamClock } from "@/lib/timezone";
import type { AppLocale } from "@/lib/constants";

interface ReportsData {
  from: string;
  to: string;
  groupBy: "day" | "month";
  summary: {
    totalOrders: number;
    totalPaidOrders: number;
    totalPaidRevenueVnd: number;
  };
  revenueSeries: Array<{ label: string; orders: number; paidRevenueVnd: number }>;
  topProducts: Array<{
    titleVi: string;
    titleEn: string;
    quantity: number;
    revenueVnd: number;
  }>;
  tiers: Record<
    "MEMBER" | "SILVER" | "GOLD",
    { count: number; pointsBalance: number; lifetimePoints: number }
  >;
  loyaltyFlow: {
    earnedPoints: number;
    redeemedPoints: number;
    refundedPoints: number;
  };
}

export default function AdminReportsPage() {
  const locale = useLocale() as AppLocale;
  const isVi = locale === "vi";

  const today = getVietnamClock().dateStr;
  const [from, setFrom] = useState(addDaysToYmd(today, -29));
  const [to, setTo] = useState(today);
  const [groupBy, setGroupBy] = useState<"day" | "month">("day");
  const [data, setData] = useState<ReportsData | null>(null);
  const [loading, setLoading] = useState(true);

  const load = async (f = from, t = to, g = groupBy) => {
    setLoading(true);
    const res = await fetch(
      `/api/admin/reports?from=${encodeURIComponent(f)}&to=${encodeURIComponent(t)}&groupBy=${g}`,
      { cache: "no-store" }
    );
    if (res.ok) setData(await res.json());
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const downloadExcel = (type: "products" | "orders" | "customers" | "revenue" | "loyalty") => {
    window.location.assign(
      `/api/admin/export?type=${type}&from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`
    );
  };

  const maxRev = Math.max(1, ...(data?.revenueSeries.map((r) => r.paidRevenueVnd) ?? [1]));
  const maxQty = Math.max(1, ...(data?.topProducts.map((p) => p.quantity) ?? [1]));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-extrabold text-ink sm:text-3xl">
          {isVi ? "Báo cáo & Xuất Excel (Microsoft Office)" : "Reports & Excel (.xlsx) Export"}
        </h1>
        <p className="mt-1 text-sm text-ink-muted">
          {isVi
            ? "Thống kê doanh thu, sản phẩm bán chạy, thành viên Maison Rewards trực tiếp từ cơ sở dữ liệu và xuất bảng tính Excel (.xlsx) chuẩn định dạng."
            : "Live database charts for revenue, bestsellers, and loyalty tiers with formatted .xlsx Excel exports."}
        </p>
      </div>

      {/* 5 One-Click Excel (.xlsx) Export Cards (Section 15) */}
      <div className="rounded-3xl border border-secondary/70 bg-primary-soft/60 p-5 sm:p-6">
        <div className="flex items-center gap-2 font-heading text-base font-bold text-ink">
          <FileSpreadsheet className="h-5 w-5 text-primary" />
          <span>
            {isVi
              ? "Xuất dữ liệu Microsoft Excel (.xlsx) — Có tiêu đề, định dạng VND, AutoFilter & dòng tổng cộng"
              : "Microsoft Excel (.xlsx) Exports — Branded headers, VND format, AutoFilter & Totals"}
          </span>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {[
            {
              type: "products" as const,
              label: isVi ? "Danh sách sản phẩm" : "Products List",
            },
            {
              type: "orders" as const,
              label: isVi ? "Danh sách đơn hàng" : "Orders List",
            },
            {
              type: "customers" as const,
              label: isVi ? "Danh sách khách hàng" : "Customers List",
            },
            {
              type: "revenue" as const,
              label: isVi ? "Báo cáo doanh thu" : "Revenue Report",
            },
            {
              type: "loyalty" as const,
              label: isVi ? "Báo cáo tích điểm" : "Loyalty Points Report",
            },
          ].map((item) => (
            <button
              key={item.type}
              type="button"
              data-testid={`export-excel-${item.type}`}
              onClick={() => downloadExcel(item.type)}
              className="flex items-center justify-between gap-2 rounded-2xl border border-border bg-surface px-4 py-3 text-left text-xs font-bold text-ink shadow-xs transition-all hover:border-primary hover:text-primary"
            >
              <span>{item.label}</span>
              <Download className="h-4 w-4 shrink-0 text-primary" />
            </button>
          ))}
        </div>
      </div>

      {/* Date Range & Group Filter */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          load(from, to, groupBy);
        }}
        className="flex flex-wrap items-end gap-3 rounded-2xl border border-border bg-surface p-4 shadow-[var(--shadow-card)]"
      >
        <div>
          <label className="text-xs font-bold text-ink-muted">
            {isVi ? "Từ ngày" : "From"}
          </label>
          <input
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            className="mt-1 block rounded-xl border border-border bg-bg px-3 py-2 text-sm text-ink"
          />
        </div>
        <div>
          <label className="text-xs font-bold text-ink-muted">
            {isVi ? "Đến ngày" : "To"}
          </label>
          <input
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            className="mt-1 block rounded-xl border border-border bg-bg px-3 py-2 text-sm text-ink"
          />
        </div>
        <div>
          <label className="text-xs font-bold text-ink-muted">
            {isVi ? "Nhóm theo" : "Group by"}
          </label>
          <select
            value={groupBy}
            onChange={(e) => setGroupBy(e.target.value as "day" | "month")}
            className="mt-1 block rounded-xl border border-border bg-bg px-3 py-2 text-sm text-ink"
          >
            <option value="day">{isVi ? "Theo ngày" : "Daily"}</option>
            <option value="month">{isVi ? "Theo tháng" : "Monthly"}</option>
          </select>
        </div>
        <button
          type="submit"
          className="inline-flex items-center gap-1.5 rounded-full bg-primary px-5 py-2.5 text-sm font-bold text-white hover:bg-primary-hover dark:text-[#18151B]"
        >
          <Filter className="h-4 w-4" />
          {isVi ? "Lọc báo cáo" : "Apply"}
        </button>
      </form>

      {loading || !data ? (
        <p className="py-8 text-center text-sm text-ink-muted">Loading...</p>
      ) : (
        <>
          {/* Period Summary Cards */}
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-border bg-surface p-5">
              <p className="text-xs font-bold text-ink-muted">
                {isVi ? "Doanh thu đã thanh toán trong kỳ" : "Paid Revenue in Period"}
              </p>
              <p className="mt-1.5 text-2xl font-extrabold text-primary tabular-nums">
                {formatVnd(data.summary.totalPaidRevenueVnd, locale)}
              </p>
            </div>
            <div className="rounded-2xl border border-border bg-surface p-5">
              <p className="text-xs font-bold text-ink-muted">
                {isVi ? "Đơn đã thanh toán / Tổng đơn" : "Paid / Total Orders"}
              </p>
              <p className="mt-1.5 text-2xl font-extrabold text-ink tabular-nums">
                {data.summary.totalPaidOrders} / {data.summary.totalOrders}
              </p>
            </div>
            <div className="rounded-2xl border border-border bg-surface p-5">
              <p className="text-xs font-bold text-ink-muted">
                {isVi ? "Biến động điểm Maison Rewards" : "Loyalty Points Flow"}
              </p>
              <p className="mt-1.5 text-base font-extrabold text-ink tabular-nums">
                <span className="text-[var(--success)]">
                  +{data.loyaltyFlow.earnedPoints}
                </span>{" "}
                /{" "}
                <span className="text-primary">
                  -{data.loyaltyFlow.redeemedPoints}
                </span>{" "}
                pts
              </p>
            </div>
          </div>

          {/* Charts Row */}
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Revenue Bar Chart */}
            <div className="rounded-3xl border border-border bg-surface p-6 shadow-[var(--shadow-card)] lg:col-span-7">
              <h2 className="flex items-center gap-2 font-heading text-base font-bold text-ink">
                <TrendingUp className="h-4 w-4 text-primary" />
                {isVi ? "Biểu đồ doanh thu" : "Revenue Chart"}
              </h2>
              {data.revenueSeries.length === 0 ? (
                <p className="mt-4 text-sm text-ink-muted">
                  {isVi ? "Chưa có dữ liệu trong khoảng ngày này." : "No orders in selected range."}
                </p>
              ) : (
                <div className="mt-4 space-y-2.5">
                  {data.revenueSeries.map((row) => (
                    <div key={row.label} className="space-y-1 text-xs">
                      <div className="flex justify-between font-semibold">
                        <span className="text-ink">{row.label}</span>
                        <span className="text-primary tabular-nums">
                          {formatVnd(row.paidRevenueVnd, locale)} ({row.orders}{" "}
                          {isVi ? "đơn" : "orders"})
                        </span>
                      </div>
                      <div className="h-3 w-full overflow-hidden rounded-full bg-bg-subtle">
                        <div
                          className="h-full rounded-full bg-primary transition-all"
                          style={{
                            width: `${Math.max(
                              4,
                              Math.round((row.paidRevenueVnd / maxRev) * 100)
                            )}%`,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Best Selling Products Chart */}
            <div className="rounded-3xl border border-border bg-surface p-6 shadow-[var(--shadow-card)] lg:col-span-5">
              <h2 className="flex items-center gap-2 font-heading text-base font-bold text-ink">
                <BarChart3 className="h-4 w-4 text-primary" />
                {isVi ? "Biểu đồ bánh bán chạy" : "Top Selling Cakes"}
              </h2>
              {data.topProducts.length === 0 ? (
                <p className="mt-4 text-sm text-ink-muted">
                  {isVi ? "Chưa có dữ liệu bán hàng." : "No sales yet."}
                </p>
              ) : (
                <div className="mt-4 space-y-3">
                  {data.topProducts.map((p, idx) => (
                    <div key={idx} className="space-y-1 text-xs">
                      <div className="flex justify-between gap-2 font-semibold">
                        <span className="truncate text-ink">
                          {isVi ? p.titleVi : p.titleEn}
                        </span>
                        <span className="shrink-0 text-primary tabular-nums">
                          {p.quantity} · {formatVnd(p.revenueVnd, locale)}
                        </span>
                      </div>
                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-bg-subtle">
                        <div
                          className="h-full rounded-full bg-secondary-strong"
                          style={{
                            width: `${Math.max(
                              8,
                              Math.round((p.quantity / maxQty) * 100)
                            )}%`,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Membership Tier Breakdown */}
          <div className="rounded-3xl border border-border bg-surface p-6 shadow-[var(--shadow-card)]">
            <h2 className="flex items-center gap-2 font-heading text-base font-bold text-ink">
              <Award className="h-4 w-4 text-primary" />
              {isVi ? "Thống kê khách hàng thành viên Maison Rewards" : "Maison Rewards Tier Breakdown"}
            </h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              {(["MEMBER", "SILVER", "GOLD"] as const).map((tier) => (
                <div
                  key={tier}
                  className="rounded-2xl border border-border bg-bg p-4"
                >
                  <p className="text-xs font-extrabold uppercase text-primary">
                    {tier}
                  </p>
                  <p className="mt-1 text-2xl font-extrabold text-ink tabular-nums">
                    {data.tiers[tier].count}{" "}
                    <span className="text-sm font-medium text-ink-muted">
                      {isVi ? "thành viên" : "members"}
                    </span>
                  </p>
                  <p className="mt-1 text-xs text-ink-muted">
                    {isVi ? "Tổng điểm hiện có" : "Points balance"}:{" "}
                    <strong>{data.tiers[tier].pointsBalance}</strong> ·{" "}
                    {isVi ? "Tích lũy" : "Lifetime"}:{" "}
                    <strong>{data.tiers[tier].lifetimePoints}</strong>
                  </p>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
