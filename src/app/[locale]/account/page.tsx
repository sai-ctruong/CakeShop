"use client";

import { Suspense, useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import {
  Award,
  CheckCircle2,
  Gift,
  LogOut,
  MapPin,
  Package,
  Palette,
  RefreshCw,
  Trash2,
  User,
} from "lucide-react";
import { Link, useRouter } from "@/i18n/navigation";
import { formatDateTimeVn, formatDateVn, formatVnd } from "@/lib/format";
import {
  CANCELLABLE_BY_CUSTOMER_STATUSES,
  LOYALTY_POINT_VALUE_VND,
  type AppLocale,
} from "@/lib/constants";
import { useUiStore } from "@/store/ui-store";
import {
  AnimatedPointsNumber,
  TierProgressBar,
  TierUpgradeConfetti,
} from "@/components/rewards/RewardsComponents";

interface AccountPayload {
  id: string;
  email: string;
  name: string;
  phone: string | null;
  role: string;
  preferredLocale: "vi" | "en";
  emailVerified: string | null;
  addresses: Array<{
    id: string;
    label: string;
    recipientName: string;
    recipientPhone: string;
    streetAddress: string;
    district: string;
    isDefault: boolean;
  }>;
  customCakes: Array<{
    id: string;
    title: string;
    diameterCm: number;
    tiers: number;
    shape: string;
    estimatedPriceVnd: number;
    status: string;
  }>;
  orders: Array<{
    id: string;
    orderNumber: string;
    trackingCode: string;
    status: string;
    paymentStatus: string;
    deliveryDate: string;
    deliverySlotLabel: string;
    totalVnd: number;
    pointsRedeemed: number;
    pointsDiscountVnd: number;
    pointsEarned: number;
    createdAt: string;
    items: Array<{
      id: string;
      titleSnapshotVi: string;
      titleSnapshotEn: string;
      quantity: number;
      totalPriceVnd: number;
    }>;
  }>;
}

interface LoyaltyPayload {
  account: {
    id: string;
    pointsBalance: number;
    lifetimePoints: number;
    tier: "MEMBER" | "SILVER" | "GOLD";
    nextTier: "MEMBER" | "SILVER" | "GOLD" | null;
    pointsToNextTier: number;
    progressPercent: number;
  };
  transactions: Array<{
    id: string;
    type: "EARN" | "REDEEM" | "REFUND" | "ADJUSTMENT";
    pointsDelta: number;
    balanceAfter: number;
    descriptionVi: string;
    descriptionEn: string;
    createdAt: string;
    order: { id: string; orderNumber: string; totalVnd: number } | null;
  }>;
}

type AccountTab = "rewards" | "orders" | "designs" | "addresses" | "profile";

function AccountInner() {
  const locale = useLocale() as AppLocale;
  const isVi = locale === "vi";
  const t = useTranslations("account");
  const tRewards = useTranslations("rewards");
  const tStatus = useTranslations("orderStatus");
  const tPay = useTranslations("paymentStatus");
  const tNav = useTranslations("nav");
  const router = useRouter();
  const searchParams = useSearchParams();
  const { status } = useSession();

  const fetchCart = useUiStore((s) => s.fetchCart);
  const setCartDrawerOpen = useUiStore((s) => s.setCartDrawerOpen);
  const showToast = useUiStore((s) => s.showToast);

  const initialTab = (searchParams.get("tab") as AccountTab) || "rewards";
  const [tab, setTab] = useState<AccountTab>(
    ["rewards", "orders", "designs", "addresses", "profile"].includes(initialTab)
      ? initialTab
      : "rewards"
  );
  const [account, setAccount] = useState<AccountPayload | null>(null);
  const [loyalty, setLoyalty] = useState<LoyaltyPayload | null>(null);
  const [loading, setLoading] = useState(true);

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [profileFeedback, setProfileFeedback] = useState<string | null>(null);

  const [addrLabel, setAddrLabel] = useState("");
  const [addrRecName, setAddrRecName] = useState("");
  const [addrRecPhone, setAddrRecPhone] = useState("");
  const [addrStreet, setAddrStreet] = useState("");
  const [addrDistrict, setAddrDistrict] = useState("Quận 1");

  useEffect(() => {
    const qTab = searchParams.get("tab") as AccountTab | null;
    if (
      qTab &&
      ["rewards", "orders", "designs", "addresses", "profile"].includes(qTab)
    ) {
      setTab(qTab);
    }
  }, [searchParams]);

  const loadAll = async () => {
    setLoading(true);
    const [accRes, loyRes] = await Promise.all([
      fetch("/api/account", { cache: "no-store" }),
      fetch("/api/account/loyalty", { cache: "no-store" }),
    ]);
    if (accRes.status === 401) {
      router.push("/auth/signin?next=/account");
      return;
    }
    if (accRes.ok) {
      const data = (await accRes.json()) as { user: AccountPayload };
      setAccount(data.user);
      setName(data.user.name);
      setPhone(data.user.phone ?? "");
    }
    if (loyRes.ok) {
      const lData = (await loyRes.json()) as LoyaltyPayload;
      setLoyalty(lData);
    }
    setLoading(false);
  };

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/auth/signin?next=/account");
      return;
    }
    if (status === "authenticated") {
      loadAll();
    }
  }, [status]);

  const handleReorder = async (orderId: string) => {
    const res = await fetch(`/api/orders/${orderId}/reorder`, { method: "POST" });
    if (res.ok) {
      await fetchCart();
      setCartDrawerOpen(true);
    }
  };

  const handleCancelOrder = async (orderId: string) => {
    const reason = window.prompt(t("cancelReasonPrompt"));
    if (!reason || reason.trim().length < 3) return;
    const res = await fetch(`/api/orders/${orderId}/cancel`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason }),
    });
    if (res.ok) {
      showToast(
        isVi
          ? "Đã hủy đơn hàng và hoàn điểm (nếu có)."
          : "Order cancelled and points refunded (if any)."
      );
      await loadAll();
    } else {
      const data = await res.json().catch(() => ({}));
      showToast(data.error || "Could not cancel order");
    }
  };

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileFeedback(null);
    const payload: Record<string, string> = { name, phone };
    if (newPassword) {
      payload.currentPassword = currentPassword;
      payload.newPassword = newPassword;
    }
    const res = await fetch("/api/account", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) {
      setProfileFeedback(isVi ? "Đã cập nhật hồ sơ thành công." : "Profile updated.");
      setCurrentPassword("");
      setNewPassword("");
      await loadAll();
    } else {
      setProfileFeedback(data.error || "Update failed");
    }
  };

  const handleResendVerification = async () => {
    const res = await fetch("/api/auth/resend-verification", { method: "POST" });
    if (res.ok) {
      showToast(isVi ? "Đã gửi lại email xác minh." : "Verification email sent.");
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/account/addresses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        label: addrLabel || (isVi ? "Nhà riêng" : "Home"),
        recipientName: addrRecName || name,
        recipientPhone: addrRecPhone || phone || "0900000000",
        streetAddress: addrStreet,
        district: addrDistrict,
        isDefault: (account?.addresses.length ?? 0) === 0,
      }),
    });
    if (res.ok) {
      setAddrLabel("");
      setAddrStreet("");
      showToast(isVi ? "Đã lưu địa chỉ mới." : "Address saved.");
      await loadAll();
    }
  };

  const handleDeleteAddress = async (id: string) => {
    await fetch(`/api/account/addresses/${id}`, { method: "DELETE" });
    await loadAll();
  };

  if (loading || !account) {
    return (
      <div className="mx-auto max-w-[1280px] px-4 py-16 text-center text-ink-muted">
        {isVi ? "Đang tải thông tin tài khoản..." : "Loading account..."}
      </div>
    );
  }

  const tierColors = {
    MEMBER: "bg-primary-soft text-primary border-secondary",
    SILVER: "bg-slate-100 text-slate-700 border-slate-300 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-600",
    GOLD: "bg-gold-soft text-gold-ink border-gold",
  };

  const navTabs: Array<{ id: AccountTab; label: string; icon: React.ReactNode }> = [
    { id: "rewards", label: t("tabRewards"), icon: <Award className="h-4 w-4" /> },
    { id: "orders", label: `${t("tabOrders")} (${account.orders.length})`, icon: <Package className="h-4 w-4" /> },
    { id: "designs", label: `${t("tabDesigns")} (${account.customCakes.length})`, icon: <Palette className="h-4 w-4" /> },
    { id: "addresses", label: t("tabAddresses"), icon: <MapPin className="h-4 w-4" /> },
    { id: "profile", label: t("tabProfile"), icon: <User className="h-4 w-4" /> },
  ];

  const loyAcc = loyalty?.account;

  return (
    <div className="bg-bg py-8 sm:py-12">
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
        {/* Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-6">
          <div>
            <h1 className="font-heading text-3xl font-extrabold text-ink">
              {t("title")}
            </h1>
            <p className="mt-1 text-sm text-ink-muted">
              {account.name} · {account.email}
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            {account.emailVerified ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--success)]/15 px-3.5 py-1.5 text-xs font-bold text-[var(--success)]">
                <CheckCircle2 className="h-3.5 w-3.5" />
                {t("emailVerified")}
              </span>
            ) : (
              <button
                type="button"
                onClick={handleResendVerification}
                className="rounded-full bg-gold-soft px-3.5 py-1.5 text-xs font-bold text-gold-ink"
              >
                {t("emailUnverified")} · {t("resendVerification")}
              </button>
            )}
            <button
              type="button"
              onClick={() => signOut({ callbackUrl: `/${locale}` })}
              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-4 py-1.5 text-xs font-semibold text-ink hover:border-[var(--danger)] hover:text-[var(--danger)]"
            >
              <LogOut className="h-3.5 w-3.5" />
              {tNav("signOut")}
            </button>
          </div>
        </div>

        {/* Tab Strip */}
        <div className="mt-6 flex flex-wrap gap-2">
          {navTabs.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-bold transition-colors ${
                tab === item.id
                  ? "bg-primary text-white shadow-xs dark:text-[#18151B]"
                  : "border border-border bg-surface text-ink-muted hover:border-primary hover:text-ink"
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </div>

        <div className="mt-6">
          {/* TAB 1: MAISON REWARDS */}
          {tab === "rewards" && loyAcc && (
            <div className="space-y-6">
              <div className="relative overflow-hidden rounded-3xl border border-border bg-surface p-6 shadow-[var(--shadow-card)] sm:p-8">
                <TierUpgradeConfetti
                  active={loyAcc.tier === "SILVER" || loyAcc.tier === "GOLD"}
                />

                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1 text-xs font-extrabold uppercase ${tierColors[loyAcc.tier]}`}
                    >
                      <Award className="h-3.5 w-3.5" />
                      {tRewards("currentTier")}: {loyAcc.tier}
                    </span>
                    <h2 className="mt-3 font-heading text-2xl font-extrabold text-ink">
                      {tRewards("title")}
                    </h2>
                    <p className="mt-1 text-sm text-ink-muted">
                      {tRewards("earnRule")} · {tRewards("redeemRule")}
                    </p>
                  </div>
                  <Link
                    href="/shop"
                    className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-bold text-white hover:bg-primary-hover dark:text-[#18151B]"
                  >
                    <Gift className="h-4 w-4" />
                    <span>{isVi ? "Đặt bánh tích điểm" : "Shop & Earn"}</span>
                  </Link>
                </div>

                {/* KPI Stats */}
                <div className="mt-6 grid gap-4 sm:grid-cols-3">
                  <div className="rounded-2xl border border-secondary/70 bg-primary-soft p-5">
                    <p className="text-xs font-bold text-ink-muted">
                      {tRewards("currentBalance")}
                    </p>
                    <p
                      data-testid="loyalty-points-balance"
                      className="mt-1.5 text-4xl font-extrabold text-primary tabular-nums"
                    >
                      <AnimatedPointsNumber value={loyAcc.pointsBalance} />
                      <span className="ml-1.5 text-base font-bold">pts</span>
                    </p>
                    <p className="mt-1 text-xs font-semibold text-ink-muted">
                      {tRewards("balanceWorth", {
                        amount: formatVnd(
                          loyAcc.pointsBalance * LOYALTY_POINT_VALUE_VND,
                          locale
                        ),
                      })}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-border bg-bg p-5">
                    <p className="text-xs font-bold text-ink-muted">
                      {tRewards("lifetimePoints")}
                    </p>
                    <p
                      data-testid="loyalty-lifetime-points"
                      className="mt-1.5 text-3xl font-extrabold text-ink tabular-nums"
                    >
                      <AnimatedPointsNumber value={loyAcc.lifetimePoints} />
                      <span className="ml-1.5 text-sm font-semibold text-ink-muted">
                        pts
                      </span>
                    </p>
                    <p className="mt-1 text-xs text-ink-muted">
                      Member &lt; 200 · Silver ≥ 200 · Gold ≥ 500
                    </p>
                  </div>

                  <div className="rounded-2xl border border-border bg-bg p-5">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="text-ink-muted">{loyAcc.tier}</span>
                      <span className="text-primary">
                        {loyAcc.nextTier ?? "MAX"} ({loyAcc.progressPercent}%)
                      </span>
                    </div>
                    <div className="mt-3">
                      <TierProgressBar
                        percent={loyAcc.progressPercent}
                        tier={loyAcc.tier}
                      />
                    </div>
                    <p className="mt-2.5 text-xs font-medium text-ink-muted">
                      {loyAcc.nextTier
                        ? tRewards("progressToTier", {
                            points: loyAcc.pointsToNextTier,
                            tier: loyAcc.nextTier,
                          })
                        : tRewards("maxTierReached")}
                    </p>
                  </div>
                </div>
              </div>

              {/* Points History Table */}
              <div className="rounded-3xl border border-border bg-surface p-6 shadow-[var(--shadow-card)]">
                <h3 className="font-heading text-lg font-bold text-ink">
                  {tRewards("historyTitle")}
                </h3>
                {!loyalty?.transactions.length ? (
                  <p className="mt-3 text-sm text-ink-muted">
                    {tRewards("noHistory")}
                  </p>
                ) : (
                  <div className="mt-4 overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-border text-xs font-bold text-ink-muted">
                        <tr>
                          <th className="py-2.5 pr-4">{isVi ? "Thời gian" : "Date"}</th>
                          <th className="py-2.5 pr-4">{isVi ? "Loại" : "Type"}</th>
                          <th className="py-2.5 pr-4">{isVi ? "Chi tiết" : "Description"}</th>
                          <th className="py-2.5 pr-4 text-right">{isVi ? "Biến động" : "Delta"}</th>
                          <th className="py-2.5 text-right">{isVi ? "Số dư sau" : "Balance"}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {loyalty.transactions.map((tx) => (
                          <tr key={tx.id}>
                            <td className="py-3 pr-4 text-xs text-ink-muted whitespace-nowrap">
                              {formatDateTimeVn(tx.createdAt, locale)}
                            </td>
                            <td className="py-3 pr-4">
                              <span
                                className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-bold ${
                                  tx.pointsDelta >= 0
                                    ? "bg-[var(--success)]/15 text-[var(--success)]"
                                    : "bg-primary-soft text-primary"
                                }`}
                              >
                                {tRewards(`type${tx.type}` as "typeEARN")}
                              </span>
                            </td>
                            <td className="py-3 pr-4 text-ink">
                              <div>{isVi ? tx.descriptionVi : tx.descriptionEn}</div>
                              {tx.order && (
                                <Link
                                  href={`/track-order?code=${tx.order.orderNumber}`}
                                  className="text-xs font-semibold text-primary hover:underline"
                                >
                                  #{tx.order.orderNumber}
                                </Link>
                              )}
                            </td>
                            <td
                              className={`py-3 pr-4 text-right font-extrabold tabular-nums ${
                                tx.pointsDelta >= 0
                                  ? "text-[var(--success)]"
                                  : "text-primary"
                              }`}
                            >
                              {tx.pointsDelta >= 0 ? `+${tx.pointsDelta}` : tx.pointsDelta}
                            </td>
                            <td className="py-3 text-right font-bold text-ink tabular-nums">
                              {tx.balanceAfter}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: ORDERS */}
          {tab === "orders" && (
            <div className="space-y-4">
              {account.orders.length === 0 ? (
                <div className="rounded-3xl border border-border bg-surface p-10 text-center">
                  <p className="text-ink-muted">
                    {isVi ? "Bạn chưa có đơn hàng nào." : "You have no orders yet."}
                  </p>
                  <Link
                    href="/shop"
                    className="mt-4 inline-block rounded-full bg-primary px-6 py-2.5 text-sm font-bold text-white dark:text-[#18151B]"
                  >
                    {isVi ? "Mua bánh ngay" : "Shop Cakes"}
                  </Link>
                </div>
              ) : (
                account.orders.map((order) => (
                  <div
                    key={order.id}
                    className="rounded-3xl border border-border bg-surface p-5 shadow-[var(--shadow-card)] sm:p-6"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
                      <div>
                        <p className="font-heading text-lg font-extrabold text-ink">
                          #{order.orderNumber}
                        </p>
                        <p className="text-xs text-ink-muted">
                          {formatDateVn(order.deliveryDate, locale)} ·{" "}
                          {order.deliverySlotLabel}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-primary-soft px-3 py-1 text-xs font-bold text-primary">
                          {tStatus(order.status as "PENDING_CONFIRMATION")}
                        </span>
                        <span className="rounded-full bg-bg-subtle px-3 py-1 text-xs font-semibold text-ink-muted">
                          {tPay(order.paymentStatus as "UNPAID")}
                        </span>
                        {order.pointsEarned > 0 && (
                          <span className="rounded-full bg-gold-soft px-3 py-1 text-xs font-bold text-gold-ink">
                            +{order.pointsEarned} pts
                          </span>
                        )}
                      </div>
                    </div>

                    <ul className="mt-3 space-y-1.5 text-sm">
                      {order.items.map((it) => (
                        <li key={it.id} className="flex justify-between">
                          <span className="text-ink">
                            {isVi ? it.titleSnapshotVi : it.titleSnapshotEn} ×{" "}
                            {it.quantity}
                          </span>
                          <span className="font-semibold text-ink tabular-nums">
                            {formatVnd(it.totalPriceVnd, locale)}
                          </span>
                        </li>
                      ))}
                    </ul>

                    {order.pointsRedeemed > 0 && (
                      <p className="mt-2 text-xs font-semibold text-primary">
                        {isVi
                          ? `Đã đổi ${order.pointsRedeemed} điểm (-${formatVnd(order.pointsDiscountVnd, locale)})`
                          : `Redeemed ${order.pointsRedeemed} pts (-${formatVnd(order.pointsDiscountVnd, locale)})`}
                      </p>
                    )}

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                      <p className="text-lg font-extrabold text-primary tabular-nums">
                        {formatVnd(order.totalVnd, locale)}
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <Link
                          href={`/track-order?code=${order.orderNumber}`}
                          className="rounded-full border border-border bg-bg px-4 py-2 text-xs font-bold text-ink hover:border-primary hover:text-primary"
                        >
                          {tNav("trackOrder")}
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleReorder(order.id)}
                          className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-xs font-bold text-white dark:text-[#18151B]"
                        >
                          <RefreshCw className="h-3.5 w-3.5" />
                          {t("reorder")}
                        </button>
                        {CANCELLABLE_BY_CUSTOMER_STATUSES.includes(
                          order.status as (typeof CANCELLABLE_BY_CUSTOMER_STATUSES)[number]
                        ) && (
                          <button
                            type="button"
                            onClick={() => handleCancelOrder(order.id)}
                            className="rounded-full border border-[var(--danger)]/40 px-4 py-2 text-xs font-bold text-[var(--danger)] hover:bg-[var(--danger)]/10"
                          >
                            {t("cancelOrder")}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* TAB 3: SAVED STUDIO DESIGNS */}
          {tab === "designs" && (
            <div className="grid gap-4 md:grid-cols-2">
              {account.customCakes.length === 0 ? (
                <div className="rounded-3xl border border-border bg-surface p-8 text-center md:col-span-2">
                  <p className="text-sm text-ink-muted">
                    {isVi
                      ? "Bạn chưa lưu mẫu bánh nào trong Cake Studio."
                      : "You have no saved Cake Studio designs."}
                  </p>
                  <Link
                    href="/studio"
                    className="mt-4 inline-block rounded-full bg-primary px-5 py-2.5 text-sm font-bold text-white dark:text-[#18151B]"
                  >
                    {tNav("studio")}
                  </Link>
                </div>
              ) : (
                account.customCakes.map((d) => (
                  <div
                    key={d.id}
                    className="flex items-center justify-between rounded-2xl border border-border bg-surface p-5 shadow-[var(--shadow-card)]"
                  >
                    <div>
                      <p className="font-heading text-base font-bold text-ink">
                        {d.title}
                      </p>
                      <p className="mt-0.5 text-xs text-ink-muted">
                        {d.diameterCm}cm · {d.tiers}{" "}
                        {isVi ? "tầng" : "tier"} · {d.shape}
                      </p>
                      <p className="mt-1.5 text-base font-extrabold text-primary tabular-nums">
                        {formatVnd(d.estimatedPriceVnd, locale)}
                      </p>
                    </div>
                    <Link
                      href="/studio"
                      className="rounded-full border border-border bg-bg px-4 py-2 text-xs font-bold text-ink hover:border-primary hover:text-primary"
                    >
                      {isVi ? "Mở Studio" : "Open Studio"}
                    </Link>
                  </div>
                ))
              )}
            </div>
          )}

          {/* TAB 4: ADDRESSES */}
          {tab === "addresses" && (
            <div className="grid gap-6 lg:grid-cols-2">
              <div className="space-y-3">
                {account.addresses.map((a) => (
                  <div
                    key={a.id}
                    className="flex items-start justify-between rounded-2xl border border-border bg-surface p-4"
                  >
                    <div>
                      <p className="text-sm font-bold text-ink">
                        {a.label} · {a.recipientName} ({a.recipientPhone})
                      </p>
                      <p className="mt-1 text-sm text-ink-muted">
                        {a.streetAddress}, {a.district}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteAddress(a.id)}
                      aria-label="Delete address"
                      className="text-ink-muted hover:text-[var(--danger)]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>

              <form
                onSubmit={handleAddAddress}
                className="space-y-3 rounded-3xl border border-border bg-surface p-6"
              >
                <h2 className="font-heading text-lg font-bold text-ink">
                  {t("addAddress")}
                </h2>
                <input
                  type="text"
                  placeholder={isVi ? "Nhãn (Nhà, Văn phòng)" : "Label (Home, Office)"}
                  value={addrLabel}
                  onChange={(e) => setAddrLabel(e.target.value)}
                  className="w-full rounded-xl border border-border bg-bg px-3.5 py-2.5 text-sm text-ink"
                />
                <div className="grid gap-3 sm:grid-cols-2">
                  <input
                    type="text"
                    placeholder={isVi ? "Người nhận" : "Recipient"}
                    value={addrRecName}
                    onChange={(e) => setAddrRecName(e.target.value)}
                    className="w-full rounded-xl border border-border bg-bg px-3.5 py-2.5 text-sm text-ink"
                  />
                  <input
                    type="tel"
                    placeholder={isVi ? "Số điện thoại" : "Phone"}
                    value={addrRecPhone}
                    onChange={(e) => setAddrRecPhone(e.target.value)}
                    className="w-full rounded-xl border border-border bg-bg px-3.5 py-2.5 text-sm text-ink"
                  />
                </div>
                <input
                  type="text"
                  required
                  placeholder={isVi ? "Số nhà, tên đường..." : "Street address..."}
                  value={addrStreet}
                  onChange={(e) => setAddrStreet(e.target.value)}
                  className="w-full rounded-xl border border-border bg-bg px-3.5 py-2.5 text-sm text-ink"
                />
                <input
                  type="text"
                  required
                  value={addrDistrict}
                  onChange={(e) => setAddrDistrict(e.target.value)}
                  className="w-full rounded-xl border border-border bg-bg px-3.5 py-2.5 text-sm text-ink"
                />
                <button
                  type="submit"
                  className="rounded-full bg-primary px-6 py-2.5 text-sm font-bold text-white dark:text-[#18151B]"
                >
                  {t("addAddress")}
                </button>
              </form>
            </div>
          )}

          {/* TAB 5: PROFILE & PASSWORD */}
          {tab === "profile" && (
            <form
              onSubmit={handleProfileSave}
              className="max-w-xl space-y-4 rounded-3xl border border-border bg-surface p-6 shadow-[var(--shadow-card)] sm:p-8"
            >
              <div>
                <label className="text-xs font-bold text-ink-muted">
                  {isVi ? "Họ và tên" : "Full name"}
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-border bg-bg px-3.5 py-2.5 text-sm text-ink"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-ink-muted">
                  {isVi ? "Số điện thoại" : "Phone"}
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-border bg-bg px-3.5 py-2.5 text-sm text-ink"
                />
              </div>
              <div className="border-t border-border pt-4">
                <p className="text-sm font-bold text-ink">{t("changePassword")}</p>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <input
                    type="password"
                    placeholder={t("currentPassword")}
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className="w-full rounded-xl border border-border bg-bg px-3.5 py-2.5 text-sm text-ink"
                  />
                  <input
                    type="password"
                    placeholder={t("newPassword")}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full rounded-xl border border-border bg-bg px-3.5 py-2.5 text-sm text-ink"
                  />
                </div>
              </div>
              {profileFeedback && (
                <p className="text-sm font-semibold text-primary">
                  {profileFeedback}
                </p>
              )}
              <button
                type="submit"
                className="rounded-full bg-primary px-6 py-3 text-sm font-bold text-white hover:bg-primary-hover dark:text-[#18151B]"
              >
                {t("saveChanges")}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export default function AccountPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-[1280px] px-4 py-16 text-center text-ink-muted">
          Loading...
        </div>
      }
    >
      <AccountInner />
    </Suspense>
  );
}
