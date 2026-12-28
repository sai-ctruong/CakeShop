"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useSession } from "next-auth/react";
import { ArrowRight, Heart } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { CakeCard, type CakeCardProduct } from "@/components/storefront/CakeCard";

interface RawWishlistProduct {
  id: string;
  slug: string;
  sku: string;
  basePriceVnd: number;
  preparationHours: number;
  isAvailable: boolean;
  isFeatured: boolean;
  isSeasonal: boolean;
  isMultiTier: boolean;
  translations: Array<{ locale: string; name: string; shortDescription: string }>;
  images: Array<{ url: string; isPrimary: boolean }>;
  variants: Array<{
    id: string;
    sizeCm: number;
    servingsLabelVi: string;
    servingsLabelEn: string;
    flavorLabelVi: string;
    flavorLabelEn: string;
    priceVnd: number;
  }>;
}

export default function FavoritesPage() {
  const locale = useLocale();
  const isVi = locale === "vi";
  const tNav = useTranslations("nav");
  const { data: session, status } = useSession();
  const [products, setProducts] = useState<CakeCardProduct[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (status === "loading") return;
    if (!session?.user) {
      setLoading(false);
      return;
    }
    fetch("/api/wishlist", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { items: [] }))
      .then((data: { items?: Array<{ product: RawWishlistProduct }> }) => {
        const mapped: CakeCardProduct[] = (data.items ?? []).map(({ product: p }) => {
          const tr =
            p.translations.find((t) => t.locale === locale) ?? p.translations[0];
          const mainImg = p.images.find((i) => i.isPrimary) ?? p.images[0];
          const altImg = p.images.find((i) => !i.isPrimary);
          return {
            id: p.id,
            slug: p.slug,
            sku: p.sku,
            basePriceVnd: p.basePriceVnd,
            preparationHours: p.preparationHours,
            isAvailable: p.isAvailable,
            isFeatured: p.isFeatured,
            isSeasonal: p.isSeasonal,
            isMultiTier: p.isMultiTier,
            name: tr?.name ?? p.slug,
            shortDescription: tr?.shortDescription ?? "",
            categoryName: "",
            imageMain: mainImg?.url ?? "/images/cakes/strawberry-symphony.jpg",
            imageAlt: altImg?.url ?? null,
            variants: p.variants.map((v) => ({
              id: v.id,
              sizeCm: v.sizeCm,
              servingsLabel: isVi ? v.servingsLabelVi : v.servingsLabelEn,
              flavorLabel: isVi ? v.flavorLabelVi : v.flavorLabelEn,
              priceVnd: v.priceVnd,
            })),
          };
        });
        setProducts(mapped);
      })
      .finally(() => setLoading(false));
  }, [session, status, locale, isVi]);

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-10 sm:px-6">
      <div className="border-b border-border pb-6">
        <h1 className="font-heading text-3xl font-extrabold text-ink">
          {tNav("favorites")}
        </h1>
        <p className="mt-2 text-sm text-ink-muted">
          {isVi
            ? "Những mẫu bánh bạn đã lưu cho các dịp sắp tới."
            : "Your saved cakes for upcoming celebrations."}
        </p>
      </div>

      {loading ? (
        <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[1, 2, 3, 4].map((k) => (
            <div key={k} className="aspect-square animate-pulse rounded-2xl bg-bg-subtle" />
          ))}
        </div>
      ) : !session?.user ? (
        <div className="mt-10 rounded-3xl border border-border bg-surface p-10 text-center">
          <Heart className="mx-auto h-8 w-8 text-primary" />
          <h2 className="mt-3 font-heading text-xl font-bold text-ink">
            {isVi
              ? "Đăng nhập để xem danh sách yêu thích"
              : "Sign in to view your favorites"}
          </h2>
          <Link
            href="/auth/signin"
            className="mt-5 inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-bold text-white dark:text-[#18151B]"
          >
            <span>{tNav("signIn")}</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      ) : products.length === 0 ? (
        <div className="mt-10 rounded-3xl border border-border bg-surface p-10 text-center">
          <p className="font-heading text-xl font-bold text-ink">
            {isVi ? "Bạn chưa lưu mẫu bánh nào" : "You haven't saved any cakes yet"}
          </p>
          <Link
            href="/shop"
            className="mt-5 inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-bold text-white dark:text-[#18151B]"
          >
            <span>{tNav("shop")}</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
          {products.map((p) => (
            <CakeCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}
