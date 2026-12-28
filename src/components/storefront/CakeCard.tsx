"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useSession } from "next-auth/react";
import { ArrowRight, Heart, ShoppingBag } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { formatVnd } from "@/lib/format";
import { useUiStore } from "@/store/ui-store";
import type { AppLocale } from "@/lib/constants";

export interface CakeCardProduct {
  id: string;
  slug: string;
  sku: string;
  basePriceVnd: number;
  preparationHours: number;
  isAvailable: boolean;
  isFeatured: boolean;
  isSeasonal: boolean;
  isMultiTier: boolean;
  name: string;
  shortDescription: string;
  categoryName: string;
  imageMain: string;
  imageAlt?: string | null;
  variants: Array<{
    id: string;
    sizeCm: number;
    servingsLabel: string;
    flavorLabel: string;
    priceVnd: number;
  }>;
}

export function CakeCard({ product }: { product: CakeCardProduct }) {
  const t = useTranslations("shop");
  const locale = useLocale() as AppLocale;
  const { data: session } = useSession();

  const wishlistIds = useUiStore((s) => s.wishlistIds);
  const toggleWishlist = useUiStore((s) => s.toggleWishlist);
  const addToCart = useUiStore((s) => s.addToCart);
  const showToast = useUiStore((s) => s.showToast);

  const [adding, setAdding] = useState(false);
  const [bounced, setBounced] = useState(false);
  const isWishlisted = wishlistIds.includes(product.id);
  const defaultVariant = product.variants[0];
  const hasSecondaryImage = Boolean(
    product.imageAlt && product.imageAlt !== product.imageMain
  );

  const handleToggleWishlist = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!session?.user) {
      showToast(
        locale === "vi"
          ? "Đăng nhập để lưu bánh vào mục yêu thích."
          : "Sign in to save cakes to favorites."
      );
      return;
    }
    await toggleWishlist(product.id);
  };

  const handleQuickAdd = async (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!product.isAvailable || adding) return;

    const rect = e.currentTarget.getBoundingClientRect();
    setAdding(true);
    setBounced(true);
    window.setTimeout(() => setBounced(false), 380);

    try {
      const ok = await addToCart({
        productId: product.id,
        variantId: defaultVariant?.id,
        quantity: 1,
        flyImageUrl: product.imageMain,
        flyOrigin: {
          x: rect.left + rect.width / 2,
          y: rect.top + rect.height / 2,
        },
        displayTitle: product.name,
      });
      if (ok) {
        showToast(`${product.name} — ${t("addedToCart")}`);
      }
    } finally {
      setAdding(false);
    }
  };

  return (
    <article
      className={`cake-card group flex flex-col overflow-hidden rounded-2xl border border-border bg-surface ${
        bounced ? "animate-cart-pop" : ""
      }`}
    >
      {/* 1:1 Square Cake Image Showcase */}
      <div className="relative aspect-square w-full overflow-hidden bg-bg-subtle">
        <Link
          href={`/products/${product.slug}`}
          aria-label={product.name}
          className="block h-full w-full"
        >
          <img
            src={product.imageMain}
            alt={product.name}
            loading="lazy"
            decoding="async"
            className="cake-photo cake-card-img h-full w-full object-cover"
          />
          {hasSecondaryImage && (
            <img
              src={product.imageAlt!}
              alt=""
              aria-hidden="true"
              loading="lazy"
              decoding="async"
              className="cake-photo cake-card-img cake-card-img-secondary pointer-events-none absolute inset-0 h-full w-full object-cover"
            />
          )}
        </Link>

        {/* Wishlist Heart */}
        <button
          type="button"
          onClick={handleToggleWishlist}
          aria-label={
            locale === "vi"
              ? isWishlisted
                ? "Bỏ khỏi danh sách yêu thích"
                : "Thêm vào danh sách yêu thích"
              : isWishlisted
                ? "Remove from favorites"
                : "Add to favorites"
          }
          className={`absolute right-2.5 top-2.5 z-10 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-border/70 bg-white/92 shadow-xs transition-colors dark:border-border-strong/80 dark:bg-[#252129]/92 ${
            isWishlisted
              ? "text-primary"
              : "text-ink-muted hover:border-primary/40 hover:text-primary"
          }`}
        >
          <Heart
            className="h-4 w-4"
            fill={isWishlisted ? "currentColor" : "none"}
            strokeWidth={2}
          />
        </button>

        {/* Compact Slide-up "View details" CTA along bottom image edge (desktop hover / keyboard focus) */}
        {product.isAvailable && (
          <div className="cake-card-hover-cta-wrap pointer-events-none absolute inset-x-0 bottom-3 z-10 justify-center px-3">
            <Link
              href={`/products/${product.slug}`}
              className="cake-card-hover-cta group/cta inline-flex items-center gap-1.5 rounded-xl border border-border/90 bg-white/96 px-3.5 py-1.5 text-xs font-semibold text-ink shadow-[0_6px_18px_-4px_rgba(41,37,42,0.22)] hover:border-primary hover:bg-primary hover:text-white dark:border-border-strong/90 dark:bg-[#252129]/96 dark:text-[#F9F5F7] dark:shadow-[0_8px_20px_-4px_rgba(0,0,0,0.6)] dark:hover:border-primary dark:hover:bg-primary dark:hover:text-[#18151B]"
            >
              <span>{t("viewDetails")}</span>
              <ArrowRight
                className="h-3.5 w-3.5 shrink-0 transition-transform duration-200 group-hover/cta:translate-x-0.5 motion-reduce:transition-none motion-reduce:group-hover/cta:translate-x-0"
                strokeWidth={2.2}
              />
            </Link>
          </div>
        )}

        {!product.isAvailable && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-surface/80 text-xs font-bold text-ink">
            {t("unavailable")}
          </div>
        )}
      </div>

      {/* Card Content */}
      <div className="flex flex-1 flex-col justify-between p-3.5 sm:p-4">
        <div>
          <Link href={`/products/${product.slug}`} className="block">
            <h3 className="line-clamp-1 font-heading text-sm font-bold text-ink transition-colors group-hover:text-primary sm:text-base">
              {product.name}
            </h3>
          </Link>
          <p className="mt-1 text-base font-extrabold text-primary tabular-nums sm:text-lg">
            {formatVnd(defaultVariant?.priceVnd ?? product.basePriceVnd, locale)}
          </p>
        </div>

        <div className="mt-3.5 flex flex-col gap-2">
          <button
            type="button"
            disabled={!product.isAvailable || adding}
            onClick={handleQuickAdd}
            className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-full bg-primary px-3.5 py-2.5 text-xs font-semibold text-white transition-all hover:bg-primary-hover active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 dark:text-[#18151B] sm:text-[13px]"
          >
            <ShoppingBag className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
            <span className="truncate">{t("addToCart")}</span>
          </button>

          {/* Direct touch-friendly "View details" button on mobile / touch devices (no hover required) */}
          <Link
            href={`/products/${product.slug}`}
            className="cake-card-mobile-detail w-full items-center justify-center gap-1 rounded-xl border border-border bg-bg px-3 py-1.5 text-xs font-semibold text-ink transition-colors hover:border-primary hover:text-primary"
          >
            <span>{t("viewDetails")}</span>
            <ArrowRight className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
          </Link>
        </div>
      </div>
    </article>
  );
}
