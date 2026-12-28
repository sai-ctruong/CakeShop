import { getTranslations, setRequestLocale } from "next-intl/server";
import { ArrowRight, Palette } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { Link } from "@/i18n/navigation";
import { HomeHero } from "@/components/storefront/HomeHero";
import { HomeRewardsBanner } from "@/components/storefront/HomeRewardsBanner";
import { CakeCard, type CakeCardProduct } from "@/components/storefront/CakeCard";
import type { AppLocale } from "@/lib/constants";

export const dynamic = "force-dynamic";

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const appLocale = (locale === "en" ? "en" : "vi") as AppLocale;
  setRequestLocale(appLocale);

  const t = await getTranslations({ locale: appLocale, namespace: "home" });

  const [categories, featuredProducts] = await Promise.all([
    prisma.category.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
      include: {
        translations: true,
        _count: { select: { products: { where: { isAvailable: true } } } },
      },
    }),
    prisma.product.findMany({
      where: { isAvailable: true },
      orderBy: [{ isFeatured: "desc" }, { sortOrder: "asc" }],
      take: 8,
      include: {
        translations: true,
        images: { orderBy: { sortOrder: "asc" } },
        variants: { where: { isAvailable: true }, orderBy: { sortOrder: "asc" } },
        category: { include: { translations: true } },
      },
    }),
  ]);

  const featuredCards: CakeCardProduct[] = featuredProducts.map((p) => {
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
      categoryName: catTr?.name ?? "",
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

  return (
    <div className="bg-bg">
      {/* SECTION 1 — Hero Banner Carousel */}
      <HomeHero />

      {/* SECTION 2 — 5 Visual Cake Categories */}
      <section className="py-8 sm:py-10">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
            <div>
              <h2 className="font-heading text-2xl font-extrabold text-ink sm:text-3xl">
                {t("categoriesTitle")}
              </h2>
              <p className="mt-1 text-[15px] text-ink-muted">
                {t("categoriesSubtitle")}
              </p>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-5 lg:gap-4">
            {categories.map((cat) => {
              const catTr =
                cat.translations.find((x) => x.locale === appLocale) ??
                cat.translations[0];
              return (
                <Link
                  key={cat.id}
                  href={`/shop?category=${cat.slug}`}
                  className="group overflow-hidden rounded-2xl border border-border bg-surface p-2.5 shadow-[var(--shadow-card)] transition-all hover:-translate-y-1 hover:border-primary/50 hover:shadow-[var(--shadow-float)]"
                >
                  <div className="aspect-[4/3] w-full overflow-hidden rounded-xl bg-bg-subtle">
                    <img
                      src={cat.imageUrl || "/images/cakes/strawberry-symphony.jpg"}
                      alt={catTr?.name || cat.slug}
                      loading="lazy"
                      className="cake-photo h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                  <div className="mt-2.5 flex items-center justify-between px-1 pb-0.5">
                    <span className="font-heading text-sm font-bold text-ink transition-colors group-hover:text-primary sm:text-[15px]">
                      {catTr?.name ?? cat.slug}
                    </span>
                    <span className="rounded-full bg-bg-subtle px-2 py-0.5 text-xs font-semibold text-ink-muted tabular-nums">
                      {cat._count.products}
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 3 — 8 Featured Cakes (4-col desktop, 2-3 tablet, 2-col mobile) */}
      <section className="py-8 sm:py-12">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <h2 className="font-heading text-2xl font-extrabold text-ink sm:text-3xl">
                {t("featuredTitle")}
              </h2>
              <p className="mt-1 text-[15px] text-ink-muted">
                {t("featuredSubtitle")}
              </p>
            </div>
            <Link
              href="/shop"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-primary hover:text-primary-hover"
            >
              <span>{t("viewAllCakes")}</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3.5 md:grid-cols-3 lg:grid-cols-4 lg:gap-5">
            {featuredCards.map((cake) => (
              <CakeCard key={cake.id} product={cake} />
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 4 — Custom Cake Studio Banner */}
      <section className="py-6 sm:py-8">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
          <div className="overflow-hidden rounded-3xl border border-secondary/70 bg-primary-soft p-6 sm:p-10">
            <div className="grid items-center gap-8 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-surface px-3.5 py-1.5 text-xs font-bold text-primary shadow-xs">
                  <Palette className="h-3.5 w-3.5" />
                  {t("studioBadge")}
                </span>
                <h2 className="mt-3 font-heading text-2xl font-extrabold leading-tight text-ink sm:text-3xl">
                  {t("studioTitle")}
                </h2>
                <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-ink-muted sm:text-base">
                  {t("studioSubtitle")}
                </p>

                <div className="mt-5 flex flex-wrap gap-2 text-xs font-semibold text-ink">
                  {(appLocale === "vi"
                    ? [
                        "1. Chọn dáng & kích thước",
                        "2. Chọn vị & màu kem",
                        "3. Topping & lời chúc",
                        "4. Xem giá & đặt ngay",
                      ]
                    : [
                        "1. Shape & Size",
                        "2. Flavor & Frosting",
                        "3. Toppings & Message",
                        "4. Review & Order",
                      ]
                  ).map((step) => (
                    <span
                      key={step}
                      className="rounded-full border border-border bg-surface px-3 py-1.5"
                    >
                      {step}
                    </span>
                  ))}
                </div>

                <div className="mt-6">
                  <Link
                    href="/studio"
                    className="inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3.5 text-[15px] font-bold text-white shadow-sm transition-colors hover:bg-primary-hover dark:text-[#18151B]"
                  >
                    <Palette className="h-4 w-4" />
                    <span>{t("studioCta")}</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-5">
                <div className="overflow-hidden rounded-2xl border border-surface/80 bg-surface shadow-[var(--shadow-card)] aspect-[4/3]">
                  <img
                    src="/images/brand/studio-craft.jpg"
                    alt="Maison de Cake Studio"
                    loading="lazy"
                    className="cake-photo h-full w-full object-cover"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 5 — Maison Rewards Membership */}
      <HomeRewardsBanner />

      {/* SECTION 6 — SiteFooter renders directly below */}
    </div>
  );
}
