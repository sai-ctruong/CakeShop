"use client";

import { useEffect, useState } from "react";
import { useLocale } from "next-intl";
import { Award, FileSpreadsheet, Search } from "lucide-react";
import { formatDateTimeVn, formatVnd } from "@/lib/format";
import type { AppLocale } from "@/lib/constants";

interface CustomerRow {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  createdAt: string;
  orderCount: number;
  totalSpentVnd: number;
  loyalty: {
    pointsBalance: number;
    lifetimePoints: number;
    tier: "MEMBER" | "SILVER" | "GOLD";
  };
  recentOrders: Array<{
    id: string;
    orderNumber: string;
    status: string;
    totalVnd: number;
    pointsEarned: number;
    pointsRedeemed: number;
    createdAt: string;
  }>;
  loyaltyTransactions: Array<{
    id: string;
    type: string;
    pointsDelta: number;
    balanceAfter: number;
    descriptionVi: string;
    descriptionEn: string;
    createdAt: string;
  }>;
}

export default function AdminCustomersPage() {
  const locale = useLocale() as AppLocale;
  const isVi = locale === "vi";

  const [customers, setCustomers] = useState<CustomerRow[]>([]);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<CustomerRow | null>(null);
  const [loading, setLoading] = useState(true);

  const load = async (q = "") => {
    setLoading(true);
    const res = await fetch(
      `/api/admin/customers${q ? `?q=${encodeURIComponent(q)}` : ""}`,
      { cache: "no-store" }
    );
    if (res.ok) {
      const data = await res.json();
      setCustomers(data.customers ?? []);
    }
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-extrabold text-ink">
            {isVi ? "Quản lý Khách hàng & Thành viên" : "Customers & Loyalty"}
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            {isVi
              ? "Xem lịch sử mua hàng, hạng thành viên và lịch sử giao dịch điểm Maison Rewards."
              : "Inspect customer purchase history, membership tiers, and Maison Rewards points ledgers."}
          </p>
        </div>

        <button
          type="button"
          onClick={() => window.location.assign("/api/admin/export?type=customers")}
          className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2.5 text-xs font-bold text-white hover:bg-primary-hover dark:text-[#18151B]"
        >
          <FileSpreadsheet className="h-4 w-4" />
          {isVi ? "Xuất Excel khách hàng" : "Export Customers (.xlsx)"}
        </button>
      </div>

      {/* Search */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          load(query);
        }}
        className="flex gap-2"
      >
        <div className="relative max-w-md flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              isVi ? "Tìm theo tên, email hoặc số điện thoại..." : "Search name, email or phone..."
            }
            className="w-full rounded-xl border border-border bg-surface py-2.5 pl-10 pr-4 text-sm text-ink"
          />
        </div>
        <button
          type="submit"
          className="rounded-xl bg-primary px-4 py-2 text-sm font-bold text-white dark:text-[#18151B]"
        >
          {isVi ? "Tìm" : "Search"}
        </button>
      </form>

      {/* Customer Table */}
      <div className="rounded-3xl border border-border bg-surface p-5 shadow-[var(--shadow-card)]">
        {loading ? (
          <p className="py-8 text-center text-sm text-ink-muted">Loading...</p>
        ) : customers.length === 0 ? (
          <p className="py-8 text-center text-sm text-ink-muted">
            {isVi ? "Chưa có khách hàng nào." : "No customers found."}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border text-xs font-bold text-ink-muted">
                <tr>
                  <th className="py-2.5 pr-4">{isVi ? "Khách hàng" : "Customer"}</th>
                  <th className="py-2.5 pr-4">{isVi ? "Số đơn" : "Orders"}</th>
                  <th className="py-2.5 pr-4 text-right">{isVi ? "Đã chi tiêu" : "Paid Spend"}</th>
                  <th className="py-2.5 pr-4">{isVi ? "Hạng" : "Tier"}</th>
                  <th className="py-2.5 pr-4 text-right">{isVi ? "Điểm hiện có" : "Balance"}</th>
                  <th className="py-2.5 pr-4 text-right">{isVi ? "Tích lũy" : "Lifetime"}</th>
                  <th className="py-2.5 text-right">{isVi ? "Chi tiết" : "Inspect"}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {customers.map((c) => (
                  <tr key={c.id}>
                    <td className="py-3 pr-4">
                      <p className="font-bold text-ink">{c.name}</p>
                      <p className="text-xs text-ink-muted">
                        {c.email} {c.phone ? `· ${c.phone}` : ""}
                      </p>
                    </td>
                    <td className="py-3 pr-4 font-semibold tabular-nums">
                      {c.orderCount}
                    </td>
                    <td className="py-3 pr-4 text-right font-bold tabular-nums">
                      {formatVnd(c.totalSpentVnd, locale)}
                    </td>
                    <td className="py-3 pr-4">
                      <span className="inline-flex items-center gap-1 rounded-full bg-gold-soft px-2.5 py-0.5 text-xs font-bold text-gold-ink">
                        <Award className="h-3 w-3" />
                        {c.loyalty.tier}
                      </span>
                    </td>
                    <td className="py-3 pr-4 text-right font-extrabold text-primary tabular-nums">
                      {c.loyalty.pointsBalance}
                    </td>
                    <td className="py-3 pr-4 text-right font-semibold text-ink-muted tabular-nums">
                      {c.loyalty.lifetimePoints}
                    </td>
                    <td className="py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setSelected(c)}
                        className="rounded-full border border-border bg-bg px-3 py-1 text-xs font-bold text-ink hover:border-primary hover:text-primary"
                      >
                        {isVi ? "Xem lịch sử" : "History"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Selected Customer Detail Panel */}
      {selected && (
        <div className="rounded-3xl border border-primary/40 bg-surface p-6 shadow-[var(--shadow-card)]">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <div>
              <h2 className="font-heading text-lg font-extrabold text-ink">
                {selected.name} · {selected.loyalty.tier} ({selected.loyalty.pointsBalance} pts)
              </h2>
              <p className="text-xs text-ink-muted">{selected.email}</p>
            </div>
            <button
              type="button"
              onClick={() => setSelected(null)}
              className="text-xs font-bold text-primary hover:underline"
            >
              {isVi ? "Đóng" : "Close"}
            </button>
          </div>

          <div className="mt-4 grid gap-6 lg:grid-cols-2">
            <div>
              <h3 className="text-sm font-bold text-ink">
                {isVi ? "Đơn hàng gần đây" : "Recent Orders"}
              </h3>
              {selected.recentOrders.length === 0 ? (
                <p className="mt-2 text-xs text-ink-muted">
                  {isVi ? "Chưa có đơn hàng." : "No orders yet."}
                </p>
              ) : (
                <ul className="mt-2 space-y-2 text-xs">
                  {selected.recentOrders.map((o) => (
                    <li
                      key={o.id}
                      className="flex items-center justify-between rounded-xl bg-bg px-3 py-2"
                    >
                      <div>
                        <span className="font-bold text-ink">#{o.orderNumber}</span>
                        <span className="ml-2 text-ink-muted">{o.status}</span>
                      </div>
                      <span className="font-bold text-primary tabular-nums">
                        {formatVnd(o.totalVnd, locale)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div>
              <h3 className="text-sm font-bold text-ink">
                {isVi ? "Lịch sử giao dịch điểm" : "Loyalty Ledger"}
              </h3>
              {selected.loyaltyTransactions.length === 0 ? (
                <p className="mt-2 text-xs text-ink-muted">
                  {isVi ? "Chưa có giao dịch điểm." : "No loyalty transactions."}
                </p>
              ) : (
                <ul className="mt-2 space-y-2 text-xs">
                  {selected.loyaltyTransactions.map((tx) => (
                    <li
                      key={tx.id}
                      className="flex items-center justify-between gap-2 rounded-xl bg-bg px-3 py-2"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-ink">
                          {isVi ? tx.descriptionVi : tx.descriptionEn}
                        </p>
                        <p className="text-[11px] text-ink-muted">
                          {formatDateTimeVn(tx.createdAt, locale)}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 font-extrabold tabular-nums ${
                          tx.pointsDelta >= 0 ? "text-[var(--success)]" : "text-primary"
                        }`}
                      >
                        {tx.pointsDelta >= 0 ? `+${tx.pointsDelta}` : tx.pointsDelta}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
