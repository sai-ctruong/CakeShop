"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { AnimatePresence, motion } from "framer-motion";
import { Minus, Plus, ShoppingBag, Trash2, X, ArrowRight, Tag } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { useUiStore } from "@/store/ui-store";
import { formatVnd } from "@/lib/format";
import type { AppLocale } from "@/lib/constants";

export function CartDrawer() {
  const t = useTranslations("cart");
  const locale = useLocale() as AppLocale;
  const open = useUiStore((s) => s.cartDrawerOpen);
  const setOpen = useUiStore((s) => s.setCartDrawerOpen);
  const cart = useUiStore((s) => s.cart);
  const lastAddedItemTitle = useUiStore((s) => s.lastAddedItemTitle);
  const updateCartItem = useUiStore((s) => s.updateCartItem);
  const removeCartItem = useUiStore((s) => s.removeCartItem);
  const applyCoupon = useUiStore((s) => s.applyCoupon);

  const [couponInput, setCouponInput] = useState("");
  const [couponFeedback, setCouponFeedback] = useState<string | null>(null);
  const [applyingCoupon, setApplyingCoupon] = useState(false);

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    setApplyingCoupon(true);
    setCouponFeedback(null);
    const res = await applyCoupon(couponInput.trim());
    setApplyingCoupon(false);
    if (!res.ok) {
      setCouponFeedback(res.error || "Invalid voucher");
    } else {
      setCouponInput("");
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[65] flex justify-end bg-ink/45 backdrop-blur-xs"
          onClick={() => setOpen(false)}
        >
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label={t("title")}
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="flex h-full w-full max-w-md flex-col bg-bg shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-border bg-surface px-6 py-4">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="h-5 w-5 text-primary" strokeWidth={2} />
                <h2 className="font-heading text-xl font-bold text-ink">
                  {t("title")} ({cart.totalQuantity})
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close cart"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-border bg-bg text-ink hover:border-primary hover:text-primary"
              >
                <X className="h-4 w-4" strokeWidth={2} />
              </button>
            </div>

            {lastAddedItemTitle && cart.items.length > 0 && (
              <div className="border-b border-border bg-secondary-soft px-6 py-2.5 text-xs text-secondary-strong">
                {locale === "vi"
                  ? `Vừa thêm vào giỏ: ${lastAddedItemTitle}`
                  : `Just added to bag: ${lastAddedItemTitle}`}
              </div>
            )}

            {/* Items */}
            <div className="flex-1 overflow-y-auto px-6 py-5">
              {cart.items.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-center">
                  <p className="font-editorial text-2xl text-ink">
                    {t("emptyTitle")}
                  </p>
                  <p className="mt-2 max-w-xs text-sm text-ink-muted">
                    {t("emptyDesc")}
                  </p>
                  <Link
                    href="/shop"
                    onClick={() => setOpen(false)}
                    className="mt-6 inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-bold text-white hover:bg-primary-hover dark:text-[#18151B]"
                  >
                    <span>{t("continueShopping")}</span>
                    <ArrowRight className="h-4 w-4" strokeWidth={2} />
                  </Link>
                </div>
              ) : (
                <ul className="space-y-5">
                  {cart.items.map((item) => {
                    const title = locale === "vi" ? item.titleVi : item.titleEn;
                    const subtitle =
                      locale === "vi" ? item.subtitleVi : item.subtitleEn;
                    return (
                      <li
                        key={item.id}
                        className="flex gap-4 border-b border-border pb-5 last:border-b-0"
                      >
                        <img
                          src={item.imageUrl}
                          alt={title}
                          className="cake-photo h-20 w-20 shrink-0 rounded-xl bg-bg-subtle object-cover"
                        />
                        <div className="flex min-w-0 flex-1 flex-col justify-between">
                          <div>
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                {item.type === "CUSTOM_CAKE" && (
                                  <span className="mb-1 inline-block text-[11px] font-medium text-accent-strong">
                                    {t("customCakeTag")}
                                  </span>
                                )}
                                <h3 className="font-editorial text-lg leading-snug text-ink">
                                  {title}
                                </h3>
                              </div>
                              <button
                                type="button"
                                onClick={() => removeCartItem(item.id)}
                                aria-label={t("remove")}
                                className="text-ink-soft transition-colors hover:text-[var(--danger)]"
                              >
                                <Trash2 className="h-4 w-4" strokeWidth={1.5} />
                              </button>
                            </div>
                            <p className="mt-0.5 text-xs text-ink-muted">
                              {subtitle}
                            </p>
                            {item.inscriptionText && (
                              <p className="mt-1 text-xs text-accent-strong">
                                {t("inscription")}: “{item.inscriptionText}”
                              </p>
                            )}
                            {item.accessoryDetails.length > 0 && (
                              <p className="mt-1 text-xs text-ink-muted">
                                {t("accessories")}:{" "}
                                {item.accessoryDetails
                                  .map((a) =>
                                    locale === "vi" ? a.labelVi : a.labelEn
                                  )
                                  .join(", ")}
                              </p>
                            )}
                          </div>

                          <div className="mt-3 flex items-center justify-between">
                            <div className="flex items-center border border-border">
                              <button
                                type="button"
                                onClick={() =>
                                  item.quantity > 1
                                    ? updateCartItem(item.id, {
                                        quantity: item.quantity - 1,
                                      })
                                    : removeCartItem(item.id)
                                }
                                aria-label="Decrease quantity"
                                className="flex h-7 w-7 items-center justify-center text-ink hover:bg-bg-subtle"
                              >
                                <Minus className="h-3.5 w-3.5" strokeWidth={1.5} />
                              </button>
                              <span className="w-8 text-center text-xs font-medium tabular-nums">
                                {item.quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  updateCartItem(item.id, {
                                    quantity: item.quantity + 1,
                                  })
                                }
                                aria-label="Increase quantity"
                                className="flex h-7 w-7 items-center justify-center text-ink hover:bg-bg-subtle"
                              >
                                <Plus className="h-3.5 w-3.5" strokeWidth={1.5} />
                              </button>
                            </div>
                            <span className="text-sm font-medium text-ink tabular-nums">
                              {formatVnd(item.lineTotalVnd, locale)}
                            </span>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            {/* Footer Totals & Checkout */}
            {cart.items.length > 0 && (
              <div className="border-t border-border bg-surface px-6 py-5">
                {/* Coupon form */}
                {cart.couponCode ? (
                  <div className="mb-4 flex items-center justify-between bg-secondary-soft px-3 py-2 text-xs text-secondary-strong">
                    <span className="flex items-center gap-1.5 font-medium">
                      <Tag className="h-3.5 w-3.5" strokeWidth={1.5} />
                      {cart.couponCode}
                    </span>
                    <button
                      type="button"
                      onClick={() => applyCoupon(null)}
                      className="underline hover:opacity-80"
                    >
                      {t("removeCoupon")}
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleApplyCoupon} className="mb-4 flex gap-2">
                    <input
                      type="text"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value)}
                      placeholder={t("couponPlaceholder")}
                      className="flex-1 border border-border bg-bg px-3 py-2 text-xs text-ink placeholder:text-ink-soft focus:border-accent-strong focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={applyingCoupon}
                      className="border border-ink px-3.5 py-2 text-xs font-medium text-ink transition-colors hover:bg-ink hover:text-bg"
                    >
                      {t("applyCoupon")}
                    </button>
                  </form>
                )}
                {(couponFeedback || cart.couponError) && (
                  <p className="mb-3 text-xs text-[var(--danger)]">
                    {couponFeedback || cart.couponError}
                  </p>
                )}

                <div className="space-y-1.5 text-sm">
                  <div className="flex justify-between text-ink-muted">
                    <span>{t("subtotal")}</span>
                    <span className="tabular-nums">
                      {formatVnd(cart.subtotalVnd, locale)}
                    </span>
                  </div>
                  {cart.accessoriesFeeVnd > 0 && (
                    <div className="flex justify-between text-ink-muted">
                      <span>{t("accessoriesFee")}</span>
                      <span className="tabular-nums">
                        {formatVnd(cart.accessoriesFeeVnd, locale)}
                      </span>
                    </div>
                  )}
                  {cart.discountVnd > 0 && (
                    <div className="flex justify-between text-secondary-strong">
                      <span>{t("discount")}</span>
                      <span className="tabular-nums">
                        -{formatVnd(cart.discountVnd, locale)}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between border-t border-border pt-2.5 text-base font-semibold text-ink">
                    <span>{t("estimatedTotal")}</span>
                    <span className="tabular-nums">
                      {formatVnd(cart.estimatedTotalVnd, locale)}
                    </span>
                  </div>
                  <p className="text-xs text-ink-muted">{t("shippingNote")}</p>
                </div>

                <div className="mt-5 flex flex-col gap-2.5">
                  <Link
                    href="/checkout"
                    onClick={() => setOpen(false)}
                    className="flex w-full items-center justify-center gap-2 rounded-full bg-primary px-6 py-3.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-primary-hover dark:text-[#18151B]"
                  >
                    <span>{t("proceedCheckout")}</span>
                    <ArrowRight className="h-4 w-4" strokeWidth={2} />
                  </Link>
                  <Link
                    href="/cart"
                    onClick={() => setOpen(false)}
                    className="text-center text-xs font-medium text-ink-muted underline-offset-4 hover:text-ink hover:underline"
                  >
                    {t("viewCart")}
                  </Link>
                </div>
              </div>
            )}
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
