"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { ArrowRight, Minus, Plus, Tag, Trash2 } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { useUiStore, type CartItemView } from "@/store/ui-store";
import { ACCESSORY_OPTIONS, type AppLocale } from "@/lib/constants";
import { formatVnd } from "@/lib/format";

function CartLineEditor({
  item,
  locale,
}: {
  item: CartItemView;
  locale: AppLocale;
}) {
  const t = useTranslations("cart");
  const isVi = locale === "vi";
  const updateCartItem = useUiStore((s) => s.updateCartItem);
  const removeCartItem = useUiStore((s) => s.removeCartItem);

  const [editing, setEditing] = useState(false);
  const [variantId, setVariantId] = useState(item.variantId || "");
  const [inscription, setInscription] = useState(item.inscriptionText || "");
  const [accessories, setAccessories] = useState<string[]>(item.accessories);
  const [saving, setSaving] = useState(false);

  const title = isVi ? item.titleVi : item.titleEn;
  const subtitle = isVi ? item.subtitleVi : item.subtitleEn;

  const toggleAcc = (code: string) => {
    setAccessories((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]
    );
  };

  const handleSave = async () => {
    setSaving(true);
    await updateCartItem(item.id, {
      ...(item.type === "PRODUCT" && variantId ? { variantId } : {}),
      inscriptionText: inscription.trim() || null,
      accessories,
    });
    setSaving(false);
    setEditing(false);
  };

  return (
    <li className="border-b border-border py-6 first:pt-0">
      <div className="flex flex-col gap-5 sm:flex-row">
        <img
          src={item.imageUrl}
          alt={title}
          className="cake-photo h-32 w-28 shrink-0 object-cover bg-bg-subtle"
        />

        <div className="flex flex-1 flex-col justify-between">
          <div>
            <div className="flex items-start justify-between gap-4">
              <div>
                {item.type === "CUSTOM_CAKE" && (
                  <span className="text-xs font-medium text-accent-strong">
                    {t("customCakeTag")}
                  </span>
                )}
                <h2 className="font-editorial text-2xl text-ink">{title}</h2>
                <p className="mt-0.5 text-xs text-ink-muted">{subtitle}</p>
              </div>
              <span className="text-base font-medium text-ink tabular-nums">
                {formatVnd(item.lineTotalVnd, locale)}
              </span>
            </div>

            {item.inscriptionText && !editing && (
              <p className="mt-2 text-xs text-accent-strong">
                {t("inscription")}: “{item.inscriptionText}”
              </p>
            )}

            {item.accessoryDetails.length > 0 && !editing && (
              <p className="mt-1 text-xs text-ink-muted">
                {t("accessories")}:{" "}
                {item.accessoryDetails
                  .map((a) => (isVi ? a.labelVi : a.labelEn))
                  .join(", ")}
              </p>
            )}

            {editing && (
              <div className="mt-4 space-y-3 bg-bg-subtle p-4 text-xs">
                {item.type === "PRODUCT" && item.availableVariants.length > 1 && (
                  <div>
                    <label className="font-medium text-ink">
                      {isVi ? "Kích thước / Biến thể" : "Size / Variant"}
                    </label>
                    <select
                      value={variantId}
                      onChange={(e) => setVariantId(e.target.value)}
                      className="mt-1 w-full border border-border bg-surface px-3 py-2 text-xs text-ink"
                    >
                      {item.availableVariants.map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.sizeCm}cm ·{" "}
                          {isVi ? v.flavorLabelVi : v.flavorLabelEn} (
                          {formatVnd(v.priceVnd, locale)})
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div>
                  <label className="font-medium text-ink">
                    {t("inscription")}
                  </label>
                  <input
                    type="text"
                    maxLength={54}
                    value={inscription}
                    onChange={(e) => setInscription(e.target.value)}
                    className="mt-1 w-full border border-border bg-surface px-3 py-2 text-xs text-ink"
                  />
                </div>

                <div>
                  <span className="font-medium text-ink">{t("accessories")}</span>
                  <div className="mt-1.5 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                    {ACCESSORY_OPTIONS.map((acc) => (
                      <label
                        key={acc.code}
                        className="flex cursor-pointer items-center gap-2 text-ink-muted"
                      >
                        <input
                          type="checkbox"
                          checked={accessories.includes(acc.code)}
                          onChange={() => toggleAcc(acc.code)}
                          className="accent-[var(--accent-strong)]"
                        />
                        <span>
                          {isVi ? acc.labelVi : acc.labelEn} (+
                          {formatVnd(acc.priceVnd, locale)})
                        </span>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleSave}
                    className="bg-ink px-4 py-1.5 text-xs font-medium text-bg"
                  >
                    {isVi ? "Lưu chỉnh sửa" : "Save"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditing(false)}
                    className="border border-border px-4 py-1.5 text-xs text-ink"
                  >
                    {isVi ? "Hủy" : "Cancel"}
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center border border-border bg-surface">
              <button
                type="button"
                onClick={() =>
                  item.quantity > 1
                    ? updateCartItem(item.id, { quantity: item.quantity - 1 })
                    : removeCartItem(item.id)
                }
                aria-label="Decrease quantity"
                className="flex h-8 w-8 items-center justify-center hover:bg-bg-subtle"
              >
                <Minus className="h-3.5 w-3.5" strokeWidth={1.5} />
              </button>
              <span className="w-9 text-center text-xs font-medium tabular-nums">
                {item.quantity}
              </span>
              <button
                type="button"
                onClick={() =>
                  updateCartItem(item.id, { quantity: item.quantity + 1 })
                }
                aria-label="Increase quantity"
                className="flex h-8 w-8 items-center justify-center hover:bg-bg-subtle"
              >
                <Plus className="h-3.5 w-3.5" strokeWidth={1.5} />
              </button>
            </div>

            <div className="flex items-center gap-4 text-xs">
              <button
                type="button"
                onClick={() => setEditing((v) => !v)}
                className="font-medium text-ink underline-offset-4 hover:text-accent-strong hover:underline"
              >
                {t("editItem")}
              </button>
              <button
                type="button"
                onClick={() => removeCartItem(item.id)}
                className="inline-flex items-center gap-1 text-ink-soft hover:text-[var(--danger)]"
              >
                <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                <span>{t("remove")}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </li>
  );
}

export default function CartPage() {
  const locale = useLocale() as AppLocale;
  const t = useTranslations("cart");
  const cart = useUiStore((s) => s.cart);
  const applyCoupon = useUiStore((s) => s.applyCoupon);

  const [couponCode, setCouponCode] = useState("");
  const [couponError, setCouponError] = useState<string | null>(null);

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponCode.trim()) return;
    setCouponError(null);
    const res = await applyCoupon(couponCode.trim());
    if (!res.ok) setCouponError(res.error || "Invalid voucher");
    else setCouponCode("");
  };

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-12 sm:px-6 lg:px-10 lg:py-16">
      <h1 className="border-b border-border pb-6 font-editorial text-4xl text-ink sm:text-5xl">
        {t("title")} ({cart.totalQuantity})
      </h1>

      {cart.items.length === 0 ? (
        <div className="mt-12 bg-surface px-6 py-16 text-center">
          <h2 className="font-editorial text-3xl text-ink">{t("emptyTitle")}</h2>
          <p className="mx-auto mt-3 max-w-md text-sm text-ink-muted">
            {t("emptyDesc")}
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link
              href="/shop"
              className="rounded-full bg-primary px-7 py-3 text-sm font-bold text-white hover:bg-primary-hover dark:text-[#18151B]"
            >
              {t("continueShopping")}
            </Link>
            <Link
              href="/studio"
              className="rounded-full border border-ink px-7 py-3 text-sm font-medium text-ink hover:bg-bg-subtle"
            >
              Cake Studio
            </Link>
          </div>
        </div>
      ) : (
        <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-12">
          <ul className="lg:col-span-8">
            {cart.items.map((item) => (
              <CartLineEditor key={item.id} item={item} locale={locale} />
            ))}
          </ul>

          <aside className="lg:col-span-4">
            <div className="sticky top-28 rounded-3xl border border-border bg-surface p-6 shadow-[var(--shadow-card)] sm:p-8">
              <h2 className="font-editorial text-2xl text-ink">
                {locale === "vi" ? "Tóm tắt giỏ hàng" : "Bag Summary"}
              </h2>

              <div className="mt-5">
                {cart.couponCode ? (
                  <div className="flex items-center justify-between bg-secondary-soft px-3.5 py-2.5 text-xs text-secondary-strong">
                    <span className="flex items-center gap-1.5 font-medium">
                      <Tag className="h-3.5 w-3.5" strokeWidth={1.5} />
                      {cart.couponCode}
                    </span>
                    <button
                      type="button"
                      onClick={() => applyCoupon(null)}
                      className="underline"
                    >
                      {t("removeCoupon")}
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleApply} className="flex gap-2">
                    <input
                      type="text"
                      value={couponCode}
                      onChange={(e) => setCouponCode(e.target.value)}
                      placeholder={t("couponPlaceholder")}
                      className="flex-1 border border-border bg-bg px-3 py-2 text-xs text-ink focus:border-accent-strong focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="border border-ink px-4 py-2 text-xs font-medium text-ink hover:bg-ink hover:text-bg"
                    >
                      {t("applyCoupon")}
                    </button>
                  </form>
                )}
                {(couponError || cart.couponError) && (
                  <p className="mt-2 text-xs text-[var(--danger)]">
                    {couponError || cart.couponError}
                  </p>
                )}
              </div>

              <div className="mt-6 space-y-2.5 border-t border-border pt-5 text-sm">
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
                <div className="flex justify-between border-t border-border pt-3 text-lg font-semibold text-ink">
                  <span>{t("estimatedTotal")}</span>
                  <span className="tabular-nums">
                    {formatVnd(cart.estimatedTotalVnd, locale)}
                  </span>
                </div>
                <p className="text-xs text-ink-muted">{t("shippingNote")}</p>
              </div>

              <Link
                href="/checkout"
                className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-primary px-6 py-3.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-primary-hover dark:text-[#18151B]"
              >
                <span>{t("proceedCheckout")}</span>
                <ArrowRight className="h-4 w-4" strokeWidth={2} />
              </Link>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
