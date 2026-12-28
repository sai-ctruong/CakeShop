"use client";

import { useEffect, useState } from "react";
import { useLocale } from "next-intl";
import { Plus, Tag } from "lucide-react";
import { formatVnd } from "@/lib/format";
import type { AppLocale } from "@/lib/constants";

interface CouponRow {
  id: string;
  code: string;
  descriptionVi: string;
  descriptionEn: string;
  discountType: "PERCENTAGE" | "FIXED_AMOUNT";
  discountValue: number;
  minOrderVnd: number;
  maxDiscountVnd: number | null;
  usedCount: number;
  usageLimit: number | null;
  isActive: boolean;
}

export default function AdminPromotionsPage() {
  const locale = useLocale() as AppLocale;
  const isVi = locale === "vi";

  const [coupons, setCoupons] = useState<CouponRow[]>([]);
  const [code, setCode] = useState("");
  const [descVi, setDescVi] = useState("");
  const [discountType, setDiscountType] = useState<"PERCENTAGE" | "FIXED_AMOUNT">(
    "PERCENTAGE"
  );
  const [discountValue, setDiscountValue] = useState(10);
  const [minOrderVnd, setMinOrderVnd] = useState(300000);
  const [msg, setMsg] = useState<string | null>(null);

  const load = async () => {
    const res = await fetch("/api/admin/coupons", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setCoupons(data.coupons ?? []);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    const now = new Date();
    const nextYear = new Date(now.getTime() + 180 * 86400000);
    const res = await fetch("/api/admin/coupons", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code: code.trim().toUpperCase(),
        descriptionVi: descVi || `Ưu đãi ${code.toUpperCase()}`,
        descriptionEn: descVi || `Promo ${code.toUpperCase()}`,
        discountType,
        discountValue: Number(discountValue),
        minOrderVnd: Number(minOrderVnd),
        maxDiscountVnd: discountType === "PERCENTAGE" ? 150000 : Number(discountValue),
        startsAt: now.toISOString(),
        endsAt: nextYear.toISOString(),
        usageLimit: 500,
        perUserLimit: 3,
      }),
    });
    if (res.ok) {
      setCode("");
      setDescVi("");
      setMsg(isVi ? "Đã tạo mã khuyến mãi mới!" : "Promotion created!");
      await load();
    } else {
      const d = await res.json().catch(() => ({}));
      setMsg(d.error || "Error");
    }
  };

  const toggleActive = async (c: CouponRow) => {
    await fetch("/api/admin/coupons", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: c.id, isActive: !c.isActive }),
    });
    await load();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-extrabold text-ink">
          {isVi ? "Quản lý Khuyến mãi & Voucher" : "Promotions & Vouchers"}
        </h1>
        <p className="mt-1 text-sm text-ink-muted">
          {isVi
            ? "Tạo và bật/tắt mã giảm giá áp dụng song song với điểm Maison Rewards."
            : "Create and manage voucher codes alongside Maison Rewards loyalty points."}
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-7">
          {coupons.map((c) => (
            <div
              key={c.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-surface p-5 shadow-[var(--shadow-card)]"
            >
              <div>
                <div className="flex items-center gap-2">
                  <Tag className="h-4 w-4 text-primary" />
                  <span className="font-heading text-base font-extrabold text-ink">
                    {c.code}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                      c.isActive
                        ? "bg-[var(--success)]/15 text-[var(--success)]"
                        : "bg-bg-subtle text-ink-muted"
                    }`}
                  >
                    {c.isActive ? (isVi ? "Đang bật" : "Active") : isVi ? "Tạm tắt" : "Off"}
                  </span>
                </div>
                <p className="mt-1 text-sm text-ink-muted">
                  {isVi ? c.descriptionVi : c.descriptionEn}
                </p>
                <p className="mt-1 text-xs text-ink-muted">
                  {c.discountType === "PERCENTAGE"
                    ? `${c.discountValue}%`
                    : formatVnd(c.discountValue, locale)}{" "}
                  · {isVi ? "Đơn tối thiểu" : "Min"} {formatVnd(c.minOrderVnd, locale)} ·{" "}
                  {isVi ? "Đã dùng" : "Used"}: {c.usedCount}
                  {c.usageLimit ? `/${c.usageLimit}` : ""}
                </p>
              </div>
              <button
                type="button"
                onClick={() => toggleActive(c)}
                className="rounded-full border border-border bg-bg px-4 py-2 text-xs font-bold text-ink hover:border-primary hover:text-primary"
              >
                {c.isActive ? (isVi ? "Tắt mã" : "Disable") : isVi ? "Bật mã" : "Enable"}
              </button>
            </div>
          ))}
        </div>

        <form
          onSubmit={handleCreate}
          className="space-y-3.5 rounded-3xl border border-border bg-surface p-6 shadow-[var(--shadow-card)] lg:col-span-5"
        >
          <h2 className="flex items-center gap-2 font-heading text-base font-bold text-ink">
            <Plus className="h-4 w-4 text-primary" />
            {isVi ? "Tạo mã giảm giá mới" : "Create New Voucher"}
          </h2>

          <input
            type="text"
            required
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="SWEET20"
            className="w-full rounded-xl border border-border bg-bg px-3.5 py-2.5 text-sm font-bold text-ink uppercase"
          />
          <input
            type="text"
            required
            value={descVi}
            onChange={(e) => setDescVi(e.target.value)}
            placeholder={isVi ? "Mô tả ngắn chương trình..." : "Short description..."}
            className="w-full rounded-xl border border-border bg-bg px-3.5 py-2.5 text-sm text-ink"
          />
          <div className="grid grid-cols-2 gap-3">
            <select
              value={discountType}
              onChange={(e) =>
                setDiscountType(e.target.value as "PERCENTAGE" | "FIXED_AMOUNT")
              }
              className="rounded-xl border border-border bg-bg px-3 py-2.5 text-sm text-ink"
            >
              <option value="PERCENTAGE">{isVi ? "Theo %" : "Percentage"}</option>
              <option value="FIXED_AMOUNT">{isVi ? "Số tiền VND" : "Fixed VND"}</option>
            </select>
            <input
              type="number"
              min={1}
              value={discountValue}
              onChange={(e) => setDiscountValue(Number(e.target.value))}
              className="rounded-xl border border-border bg-bg px-3 py-2.5 text-sm text-ink"
            />
          </div>
          <div>
            <label className="text-xs font-bold text-ink-muted">
              {isVi ? "Giá trị đơn tối thiểu (VND)" : "Minimum Order (VND)"}
            </label>
            <input
              type="number"
              min={0}
              step={10000}
              value={minOrderVnd}
              onChange={(e) => setMinOrderVnd(Number(e.target.value))}
              className="mt-1 w-full rounded-xl border border-border bg-bg px-3.5 py-2.5 text-sm text-ink"
            />
          </div>
          {msg && <p className="text-xs font-bold text-primary">{msg}</p>}
          <button
            type="submit"
            className="w-full rounded-full bg-primary py-3 text-sm font-bold text-white hover:bg-primary-hover dark:text-[#18151B]"
          >
            {isVi ? "Lưu mã khuyến mãi" : "Save Voucher"}
          </button>
        </form>
      </div>
    </div>
  );
}
