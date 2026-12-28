import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { prisma } from "@/lib/prisma";
import {
  ProductDetailClient,
  type ProductDetailData,
} from "@/components/storefront/ProductDetailClient";
import type { CakeCardProduct } from "@/components/storefront/CakeCard";
import type { AppLocale } from "@/lib/constants";

export const dynamic = "force-dynamic";

const APP_URL = process.env.NEXT_PUBLIC_APP_URL || "http://127.0.0.1:3000";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const product = await prisma.product.findUnique({
    where: { slug },
    include: {
      translations: true,
      images: { orderBy: { sortOrder: "asc" } },
    },
  });
  if (!product) return { title: "Not Found" };
  const tr =
    product.translations.find((t) => t.locale === locale) ??
    product.translations[0];
  const img = product.images[0]?.url;

  return {
    title: tr.name,
    description: tr.shortDescription,
    alternates: {
      canonical: `/${locale}/products/${slug}`,
      languages: {
        "vi-VN": `/vi/products/${slug}`,
        en: `/en/products/${slug}`,
      },
    },
    openGraph: {
      title: `${tr.name} · MAISON DE CAKE`,
      description: tr.shortDescription,
      images: img ? [{ url: img }] : undefined,
    },
  };
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  const appLocale = (locale === "en" ? "en" : "vi") as AppLocale;
  setRequestLocale(appLocale);

  const product = await prisma.product.findUnique({
    where: { slug },
    include: {
      category: { include: { translations: true } },
      translations: true,
      images: { orderBy: { sortOrder: "asc" } },
      variants: { where: { isAvailable: true }, orderBy: { sortOrder: "asc" } },
      reviews: {
        where: { status: "APPROVED" },
        orderBy: { createdAt: "desc" },
        include: { user: { select: { name: true } } },
      },
    },
  });

  if (!product) notFound();

  const relatedRaw = await prisma.product.findMany({
    where: {
      id: { not: product.id },
      isAvailable: true,
    },
    take: 4,
    orderBy: [{ categoryId: "asc" }, { isFeatured: "desc" }],
    include: {
      translations: true,
      images: { orderBy: { sortOrder: "asc" } },
      variants: { where: { isAvailable: true }, orderBy: { sortOrder: "asc" } },
      category: { include: { translations: true } },
    },
  });

  const tr =
    product.translations.find((t) => t.locale === appLocale) ??
    product.translations[0];
  const catTr =
    product.category.translations.find((t) => t.locale === appLocale) ??
    product.category.translations[0];

  const detailData: ProductDetailData = {
    id: product.id,
    slug: product.slug,
    basePriceVnd: product.basePriceVnd,
    isAvailable: product.isAvailable,
    allowInscription: product.allowInscription,
    maxInscriptionChars: product.maxInscriptionChars,
    name: tr.name,
    shortDescription: tr.shortDescription,
    description: tr.description,
    spongeType: tr.spongeType,
    creamType: tr.creamType,
    ingredients: tr.ingredients,
    allergens: tr.allergens,
    storageInstructions: tr.storageInstructions,
    categoryName: catTr?.name ?? product.category.slug,
    categorySlug: product.category.slug,
    images: product.images.map((img) => ({
      id: img.id,
      url: img.url,
      alt: appLocale === "vi" ? img.altVi : img.altEn,
    })),
    variants: product.variants.map((v) => ({
      id: v.id,
      sizeCm: v.sizeCm,
      servingsLabel: appLocale === "vi" ? v.servingsLabelVi : v.servingsLabelEn,
      flavorLabel: appLocale === "vi" ? v.flavorLabelVi : v.flavorLabelEn,
      priceVnd: v.priceVnd,
    })),
    reviews: product.reviews.map((r) => ({
      id: r.id,
      rating: r.rating,
      title: r.title,
      content: r.content,
      createdAt: r.createdAt.toISOString(),
      user: { name: r.user.name },
    })),
  };

  const relatedCards: CakeCardProduct[] = relatedRaw.map((p) => {
    const pTr =
      p.translations.find((x) => x.locale === appLocale) ?? p.translations[0];
    const pCat =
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
      name: pTr?.name ?? p.slug,
      shortDescription: pTr?.shortDescription ?? "",
      categoryName: pCat?.name ?? "",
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

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: tr.name,
    description: tr.shortDescription,
    image: product.images.map((i) => `${APP_URL}${i.url}`),
    brand: { "@type": "Brand", name: "MAISON DE CAKE" },
    offers: {
      "@type": "AggregateOffer",
      priceCurrency: "VND",
      lowPrice: Math.min(
        ...product.variants.map((v) => v.priceVnd),
        product.basePriceVnd
      ),
      highPrice: Math.max(
        ...product.variants.map((v) => v.priceVnd),
        product.basePriceVnd
      ),
      availability: product.isAvailable
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <ProductDetailClient product={detailData} related={relatedCards} />
    </>
  );
}
