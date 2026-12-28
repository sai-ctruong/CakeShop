"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useSession } from "next-auth/react";
import {
  AlertCircle,
  Check,
  ChefHat,
  Heart,
  Minus,
  Plus,
  ShoppingBag,
  Snowflake,
  Star,
  Zap,
} from "lucide-react";
import { Link, useRouter } from "@/i18n/navigation";
import { ACCESSORY_OPTIONS, type AppLocale } from "@/lib/constants";
import { formatVnd } from "@/lib/format";
import { useUiStore } from "@/store/ui-store";
import { CakeCard, type CakeCardProduct } from "./CakeCard";

export interface ProductDetailData {
  id: string;
  slug: string;
  basePriceVnd: number;
  isAvailable: boolean;
  allowInscription: boolean;
  maxInscriptionChars: number;
  name: string;
  shortDescription: string;
  description: string;
  spongeType: string;
  creamType: string;
  ingredients: string;
  allergens: string;
  storageInstructions: string;
  categoryName: string;
  categorySlug: string;
  images: Array<{ id: string; url: string; alt: string }>;
  variants: Array<{
    id: string;
    sizeCm: number;
    servingsLabel: string;
    flavorLabel: string;
    priceVnd: number;
  }>;
  reviews: Array<{
    id: string;
    rating: number;
    title: string | null;
    content: string;
    createdAt: string;
    user: { name: string };
  }>;
}

const SIMPLE_ACCESSORIES = ACCESSORY_OPTIONS.filter((a) =>
  ["number-candle", "spiral-candles", "greeting-card"].includes(a.code)
);

export function ProductDetailClient({
  product,
  related,
}: {
  product: ProductDetailData;
  related: CakeCardProduct[];
}) {
  const t = useTranslations("product");
  const tNav = useTranslations("nav");
  const locale = useLocale() as AppLocale;
  const router = useRouter();
  const { data: session } = useSession();

  const addToCart = useUiStore((s) => s.addToCart);
  const setCartDrawerOpen = useUiStore((s) => s.setCartDrawerOpen);
  const showToast = useUiStore((s) => s.showToast);
  const wishlistIds = useUiStore((s) => s.wishlistIds);
  const toggleWishlist = useUiStore((s) => s.toggleWishlist);

  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [selectedVariantId, setSelectedVariantId] = useState(
    product.variants[0]?.id ?? ""
  );
  const [inscription, setInscription] = useState("");
  const [selectedAccessories, setSelectedAccessories] = useState<string[]>([]);
  const [quantity, setQuantity] = useState(1);
  const [submitting, setSubmitting] = useState(false);

  // Review state
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState("");
  const [reviewContent, setReviewContent] = useState("");
  const [reviewMsg, setReviewMsg] = useState<string | null>(null);

  const activeVariant =
    product.variants.find((v) => v.id === selectedVariantId) ?? product.variants[0];
  const unitPriceVnd = activeVariant?.priceVnd ?? product.basePriceVnd;
  const accessoriesFee = selectedAccessories.reduce((sum, code) => {
    const found = SIMPLE_ACCESSORIES.find((a) => a.code === code);
    return sum + (found?.priceVnd ?? 0);
  }, 0);
  const lineTotalVnd = (unitPriceVnd + accessoriesFee) * quantity;

  const isWishlisted = wishlistIds.includes(product.id);
  const activeImage =
    product.images[activeImageIdx] ??
    product.images[0] ?? {
      id: "fallback",
      url: "/images/cakes/strawberry-symphony.jpg",
      alt: product.name,
    };

  const toggleAccessory = (code: string) => {
    setSelectedAccessories((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]
    );
  };

  const addItem = async (
    redirectCheckout: boolean,
    e?: React.MouseEvent<HTMLButtonElement>
  ) => {
    if (!product.isAvailable || submitting) return;
    setSubmitting(true);
    const rect = e?.currentTarget.getBoundingClientRect();

    try {
      const ok = await addToCart({
        productId: product.id,
        variantId: activeVariant?.id,
        quantity,
        inscriptionText: inscription.trim() || undefined,
        accessories: selectedAccessories,
        flyImageUrl: !redirectCheckout ? activeImage.url : undefined,
        flyOrigin:
          rect && !redirectCheckout
            ? { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
            : undefined,
        displayTitle: product.name,
        openDrawer: !redirectCheckout,
      });
      if (!ok) return;
      if (redirectCheckout) {
        setCartDrawerOpen(false);
        router.push("/checkout");
      } else {
        showToast(
          locale === "vi"
            ? `Đã thêm ${product.name} vào giỏ hàng!`
            : `Added ${product.name} to cart!`
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleWishlist = async () => {
    if (!session?.user) {
      showToast(
        locale === "vi"
          ? "Đăng nhập để lưu bánh yêu thích."
          : "Sign in to save favorites."
      );
      return;
    }
    await toggleWishlist(product.id);
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setReviewMsg(null);
    const res = await fetch("/api/reviews", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        productId: product.id,
        rating: reviewRating,
        title: reviewTitle.trim() || undefined,
        content: reviewContent.trim(),
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) {
      setReviewMsg(t("reviewSubmitted"));
      setReviewTitle("");
      setReviewContent("");
    } else {
      setReviewMsg(data.error || "Error");
    }
  };

  return (
    <div className="bg-bg pb-24 pt-6 sm:py-10">
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
        {/* Clean Breadcrumb */}
        <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap items-center gap-2 text-sm text-ink-muted">
          <Link href="/" className="hover:text-primary">
            {tNav("home")}
          </Link>
          <span>/</span>
          <Link href="/shop" className="hover:text-primary">
            {tNav("shop")}
          </Link>
          <span>/</span>
          <Link
            href={`/shop?category=${product.categorySlug}`}
            className="hover:text-primary"
          >
            {product.categoryName}
          </Link>
          <span>/</span>
          <span className="font-semibold text-ink">{product.name}</span>
        </nav>

        {/* Main 2-Column Product Layout */}
        <div className="grid gap-8 lg:grid-cols-12 lg:gap-10">
          {/* Left: Square Image Gallery */}
          <div className="lg:col-span-6">
            <div className="overflow-hidden rounded-3xl border border-border bg-surface shadow-[var(--shadow-card)]">
              <div className="aspect-square w-full overflow-hidden bg-bg-subtle">
                <img
                  src={activeImage.url}
                  alt={activeImage.alt}
                  className="cake-photo h-full w-full object-cover"
                />
              </div>
            </div>

            {product.images.length > 1 && (
              <div className="mt-3.5 grid grid-cols-4 gap-3">
                {product.images.map((img, idx) => (
                  <button
                    key={img.id}
                    type="button"
                    onClick={() => setActiveImageIdx(idx)}
                    className={`overflow-hidden rounded-2xl border-2 bg-surface transition-all aspect-square ${
                      idx === activeImageIdx
                        ? "border-primary shadow-sm"
                        : "border-transparent opacity-75 hover:opacity-100"
                    }`}
                  >
                    <img
                      src={img.url}
                      alt={img.alt}
                      className="cake-photo h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right: Purchase & Customization Column */}
          <div className="lg:col-span-6">
            <div className="rounded-3xl border border-border bg-surface p-6 shadow-[var(--shadow-card)] sm:p-8">
              <span className="inline-block rounded-full bg-primary-soft px-3 py-1 text-xs font-bold text-primary">
                {product.categoryName}
              </span>

              <h1 className="mt-3 font-heading text-2xl font-extrabold text-ink sm:text-3xl">
                {product.name}
              </h1>

              <div className="mt-2.5 flex items-baseline gap-3">
                <p
                  data-testid="product-detail-price"
                  className="text-2xl font-extrabold text-primary tabular-nums sm:text-3xl"
                >
                  {formatVnd(unitPriceVnd, locale)}
                </p>
                {activeVariant && (
                  <span className="text-sm text-ink-muted">
                    ({activeVariant.sizeCm}cm · {activeVariant.servingsLabel})
                  </span>
                )}
              </div>

              <p className="mt-3.5 text-[15px] leading-relaxed text-ink-muted">
                {product.shortDescription}
              </p>

              {/* Size Selector */}
              {product.variants.length > 0 && (
                <div className="mt-6">
                  <p className="text-sm font-bold text-ink">{t("selectSize")}</p>
                  <div className="mt-2.5 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                    {product.variants.map((v) => {
                      const active = v.id === activeVariant?.id;
                      return (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() => setSelectedVariantId(v.id)}
                          className={`rounded-2xl border-2 px-3.5 py-3 text-left transition-all ${
                            active
                              ? "border-primary bg-primary-soft text-ink"
                              : "border-border bg-bg text-ink hover:border-secondary"
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-sm font-bold">{v.sizeCm} cm</span>
                            {active && <Check className="h-4 w-4 text-primary" />}
                          </div>
                          <p className="mt-0.5 text-xs text-ink-muted">
                            {v.servingsLabel}
                          </p>
                          <p className="mt-1 text-sm font-bold text-primary tabular-nums">
                            {formatVnd(v.priceVnd, locale)}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Cake Inscription */}
              {product.allowInscription && (
                <div className="mt-5">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="cake-inscription"
                      className="text-sm font-bold text-ink"
                    >
                      {t("inscriptionLabel")}
                    </label>
                    <span className="text-xs text-ink-muted tabular-nums">
                      {inscription.length}/{product.maxInscriptionChars}
                    </span>
                  </div>
                  <input
                    id="cake-inscription"
                    type="text"
                    maxLength={product.maxInscriptionChars}
                    value={inscription}
                    onChange={(e) => setInscription(e.target.value)}
                    placeholder={t("inscriptionPlaceholder")}
                    className="mt-1.5 w-full rounded-xl border border-border bg-bg px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-soft focus:border-primary focus:outline-none"
                  />
                  <p className="mt-1 text-xs text-ink-muted">
                    {t("inscriptionHint", { max: product.maxInscriptionChars })}
                  </p>
                </div>
              )}

              {/* Optional Candles & Greeting Card */}
              <div className="mt-5">
                <p className="text-sm font-bold text-ink">
                  {t("accessoriesLabel")}
                </p>
                <div className="mt-2 space-y-2">
                  {SIMPLE_ACCESSORIES.map((acc) => {
                    const checked = selectedAccessories.includes(acc.code);
                    return (
                      <label
                        key={acc.code}
                        className={`flex cursor-pointer items-center justify-between rounded-xl border px-3.5 py-2.5 text-sm transition-colors ${
                          checked
                            ? "border-primary bg-primary-soft/60"
                            : "border-border bg-bg hover:border-secondary"
                        }`}
                      >
                        <span className="flex items-center gap-2.5 font-medium text-ink">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleAccessory(acc.code)}
                            className="h-4 w-4 accent-[var(--primary)]"
                          />
                          {locale === "vi" ? acc.labelVi : acc.labelEn}
                        </span>
                        <span className="font-semibold text-primary tabular-nums">
                          +{formatVnd(acc.priceVnd, locale)}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Quantity + Actions */}
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <div className="flex items-center rounded-full border border-border bg-bg p-1">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    aria-label="Decrease quantity"
                    className="flex h-9 w-9 items-center justify-center rounded-full text-ink hover:bg-surface"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="w-10 text-center text-sm font-bold text-ink tabular-nums">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                    aria-label="Increase quantity"
                    className="flex h-9 w-9 items-center justify-center rounded-full text-ink hover:bg-surface"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleToggleWishlist}
                  className={`inline-flex h-11 items-center gap-1.5 rounded-full border px-4 text-sm font-semibold transition-colors ${
                    isWishlisted
                      ? "border-primary bg-primary-soft text-primary"
                      : "border-border bg-bg text-ink hover:border-primary"
                  }`}
                >
                  <Heart
                    className="h-4 w-4"
                    fill={isWishlisted ? "currentColor" : "none"}
                  />
                  <span>
                    {isWishlisted ? t("savedFavorite") : t("saveFavorite")}
                  </span>
                </button>
              </div>

              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  disabled={!product.isAvailable || submitting}
                  onClick={(e) => addItem(false, e)}
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-primary px-6 py-3.5 text-[15px] font-bold text-white shadow-sm transition-colors hover:bg-primary-hover disabled:opacity-50 dark:text-[#18151B]"
                >
                  <ShoppingBag className="h-4 w-4" />
                  <span>
                    {t("addToCart")} · {formatVnd(lineTotalVnd, locale)}
                  </span>
                </button>
                <button
                  type="button"
                  disabled={!product.isAvailable || submitting}
                  onClick={() => addItem(true)}
                  className="inline-flex items-center justify-center gap-2 rounded-full border-2 border-primary bg-surface px-6 py-3.5 text-[15px] font-bold text-primary transition-colors hover:bg-primary-soft disabled:opacity-50"
                >
                  <Zap className="h-4 w-4" />
                  <span>{t("buyNow")}</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Ingredients, Allergens & Storage Cards */}
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          <div className="rounded-2xl border border-border bg-surface p-5 shadow-[var(--shadow-card)]">
            <h2 className="flex items-center gap-2 font-heading text-base font-bold text-ink">
              <ChefHat className="h-4 w-4 text-primary" />
              {t("ingredientsTitle")}
            </h2>
            <p className="mt-2 text-sm text-ink-muted">
              <strong className="text-ink">{t("spongeLabel")}:</strong>{" "}
              {product.spongeType}
            </p>
            <p className="mt-1 text-sm text-ink-muted">
              <strong className="text-ink">{t("creamLabel")}:</strong>{" "}
              {product.creamType}
            </p>
            <p className="mt-2 text-sm leading-relaxed text-ink-muted">
              {product.ingredients}
            </p>
          </div>

          <div className="rounded-2xl border border-border bg-surface p-5 shadow-[var(--shadow-card)]">
            <h2 className="flex items-center gap-2 font-heading text-base font-bold text-ink">
              <AlertCircle className="h-4 w-4 text-[var(--warning)]" />
              {t("allergensTitle")}
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-ink-muted">
              {product.allergens}
            </p>
          </div>

          <div className="rounded-2xl border border-border bg-surface p-5 shadow-[var(--shadow-card)]">
            <h2 className="flex items-center gap-2 font-heading text-base font-bold text-ink">
              <Snowflake className="h-4 w-4 text-primary" />
              {t("storageTitle")}
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-ink-muted">
              {product.storageInstructions}
            </p>
          </div>
        </div>

        {/* Customer Reviews */}
        <section className="mt-10 rounded-3xl border border-border bg-surface p-6 sm:p-8">
          <h2 className="font-heading text-xl font-bold text-ink">
            {t("reviewsTitle")} ({product.reviews.length})
          </h2>

          {product.reviews.length === 0 ? (
            <p className="mt-2 text-sm text-ink-muted">{t("noReviewsYet")}</p>
          ) : (
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              {product.reviews.map((rev) => (
                <div
                  key={rev.id}
                  className="rounded-2xl border border-border bg-bg p-4"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-ink">
                      {rev.user.name}
                    </span>
                    <span className="inline-flex items-center gap-0.5 text-amber-500">
                      {Array.from({ length: rev.rating }).map((_, i) => (
                        <Star key={i} className="h-3.5 w-3.5 fill-current" />
                      ))}
                    </span>
                  </div>
                  {rev.title && (
                    <p className="mt-1.5 text-sm font-semibold text-ink">
                      {rev.title}
                    </p>
                  )}
                  <p className="mt-1 text-sm text-ink-muted">{rev.content}</p>
                </div>
              ))}
            </div>
          )}

          {session?.user && (
            <form
              onSubmit={handleReviewSubmit}
              className="mt-6 border-t border-border pt-6"
            >
              <h3 className="text-sm font-bold text-ink">
                {t("writeReviewTitle")}
              </h3>
              <div className="mt-3 flex flex-wrap gap-3">
                <select
                  value={reviewRating}
                  onChange={(e) => setReviewRating(Number(e.target.value))}
                  aria-label={t("reviewRating")}
                  className="rounded-xl border border-border bg-bg px-3 py-2 text-sm text-ink"
                >
                  {[5, 4, 3, 2, 1].map((n) => (
                    <option key={n} value={n}>
                      {n} ★
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={reviewTitle}
                  onChange={(e) => setReviewTitle(e.target.value)}
                  placeholder={t("reviewHeadline")}
                  className="flex-1 rounded-xl border border-border bg-bg px-3.5 py-2 text-sm text-ink"
                />
              </div>
              <textarea
                rows={2}
                required
                value={reviewContent}
                onChange={(e) => setReviewContent(e.target.value)}
                placeholder={t("reviewContent")}
                className="mt-2.5 w-full rounded-xl border border-border bg-bg px-3.5 py-2.5 text-sm text-ink"
              />
              {reviewMsg && (
                <p className="mt-2 text-sm font-medium text-primary">
                  {reviewMsg}
                </p>
              )}
              <button
                type="submit"
                className="mt-3 rounded-full bg-primary px-5 py-2 text-sm font-semibold text-white dark:text-[#18151B]"
              >
                {t("submitReview")}
              </button>
            </form>
          )}
        </section>

        {/* Related Products */}
        {related.length > 0 && (
          <section className="mt-12">
            <h2 className="font-heading text-2xl font-extrabold text-ink">
              {t("relatedTitle")}
            </h2>
            <div className="mt-5 grid grid-cols-2 gap-3.5 md:grid-cols-4 lg:gap-5">
              {related.map((item) => (
                <CakeCard key={item.id} product={item} />
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Mobile Sticky Add-to-Cart Bar */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface/95 px-4 py-3 backdrop-blur-sm lg:hidden">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs text-ink-muted">{activeVariant?.sizeCm}cm</p>
            <p className="text-base font-extrabold text-primary tabular-nums">
              {formatVnd(lineTotalVnd, locale)}
            </p>
          </div>
          <button
            type="button"
            disabled={!product.isAvailable || submitting}
            onClick={(e) => addItem(false, e)}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-primary py-3 text-sm font-bold text-white dark:text-[#18151B]"
          >
            <ShoppingBag className="h-4 w-4" />
            <span>{t("addToCart")}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
