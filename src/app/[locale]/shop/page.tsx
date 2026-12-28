import { Suspense } from "react";
import { setRequestLocale } from "next-intl/server";
import { prisma } from "@/lib/prisma";
import { ShopClient, type ShopProductItem } from "@/components/storefront/ShopClient";
import type { AppLocale } from "@/lib/constants";

export const dynamic = "force-dynamic";

export default async function ShopPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const appLocale = (locale === "en" ? "en" : "vi") as AppLocale;
  setRequestLocale(appLocale);

  const [products, categories] = await Promise.all([
    prisma.product.findMany({
      orderBy: [{ isFeatured: "desc" }, { sortOrder: "asc" }],
      include: {
        translations: true,
        images: { orderBy: { sortOrder: "asc" } },
        variants: { where: { isAvailable: true }, orderBy: { sortOrder: "asc" } },
        category: { include: { translations: true } },
      },
    }),
    prisma.category.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
      include: { translations: true },
    }),
  ]);

  const mappedProducts: ShopProductItem[] = products.map((p) => {
    const tr =
      p.translations.find((x) => x.locale === appLocale) ?? p.translations[0];
    const catTr =
      p.category.translations.find((x) => x.locale === appLocale) ??
      p.category.translations[0];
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
      categoryName: catTr?.name ?? p.category.slug,
      categorySlug: p.category.slug,
      createdAt: p.createdAt.toISOString(),
      imageMain: mainImg?.url ?? "/images/cakes/strawberry-symphony.jpg",
      imageAlt: altImg?.url ?? null,
      variants: p.variants.map((v) => ({
        id: v.id,
        sizeCm: v.sizeCm,
        servingsLabel: appLocale === "vi" ? v.servingsLabelVi : v.servingsLabelEn,
        flavorLabel: appLocale === "vi" ? v.flavorLabelVi : v.flavorLabelEn,
        priceVnd: v.priceVnd,
      })),
    };
  });

  const mappedCategories = categories.map((c) => {
    const tr =
      c.translations.find((x) => x.locale === appLocale) ?? c.translations[0];
    return {
      slug: c.slug,
      name: tr?.name ?? c.slug,
    };
  });

  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-[1280px] px-4 py-12 text-center text-ink-muted">
          Loading...
        </div>
      }
    >
      <ShopClient products={mappedProducts} categories={mappedCategories} />
    </Suspense>
  );
}
