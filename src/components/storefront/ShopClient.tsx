"use client";

import { useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { CakeCard, type CakeCardProduct } from "./CakeCard";
import { Link } from "@/i18n/navigation";

export interface ShopProductItem extends CakeCardProduct {
  categorySlug: string;
  createdAt: string;
}

export function ShopClient({
  products,
  categories,
}: {
  products: ShopProductItem[];
  categories: Array<{ slug: string; name: string }>;
}) {
  const t = useTranslations("shop");
  const searchParams = useSearchParams();

  const [query, setQuery] = useState(searchParams.get("q") || "");
  const [category, setCategory] = useState(searchParams.get("category") || "all");
  const [priceRange, setPriceRange] = useState("all");
  const [sortBy, setSortBy] = useState("featured");
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  useEffect(() => {
    const q = searchParams.get("q");
    const c = searchParams.get("category");
    if (q !== null) setQuery(q);
    if (c !== null) setCategory(c || "all");
  }, [searchParams]);

  const filtered = useMemo(() => {
    const qLower = query.trim().toLowerCase();

    const list = products.filter((p) => {
      if (qLower) {
        const match =
          p.name.toLowerCase().includes(qLower) ||
          p.shortDescription.toLowerCase().includes(qLower) ||
          p.categoryName.toLowerCase().includes(qLower);
        if (!match) return false;
      }
      if (category !== "all" && p.categorySlug !== category) return false;
      if (priceRange === "under420" && p.basePriceVnd >= 420000) return false;
      if (
        priceRange === "420to500" &&
        (p.basePriceVnd < 420000 || p.basePriceVnd > 500000)
      ) {
        return false;
      }
      if (priceRange === "above500" && p.basePriceVnd <= 500000) return false;
      return true;
    });

    const sorted = [...list];
    if (sortBy === "price-asc") {
      sorted.sort((a, b) => a.basePriceVnd - b.basePriceVnd);
    } else if (sortBy === "price-desc") {
      sorted.sort((a, b) => b.basePriceVnd - a.basePriceVnd);
    } else if (sortBy === "newest") {
      sorted.sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    } else {
      sorted.sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured));
    }

    return sorted;
  }, [products, query, category, priceRange, sortBy]);

  const hasActiveFilters =
    query.trim() !== "" || category !== "all" || priceRange !== "all";

  const clearAll = () => {
    setQuery("");
    setCategory("all");
    setPriceRange("all");
    setSortBy("featured");
  };

  return (
    <div className="bg-bg py-8 sm:py-12">
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
        {/* Page Heading */}
        <div className="pb-6">
          <h1 className="font-heading text-3xl font-extrabold text-ink sm:text-4xl">
            {t("title")}
          </h1>
          <p className="mt-2 max-w-2xl text-[15px] text-ink-muted sm:text-base">
            {t("subtitle")}
          </p>
        </div>

        {/* Category Pills Row (Desktop & Scrollable Mobile) */}
        <div className="flex items-center gap-2 overflow-x-auto pb-3">
          <button
            type="button"
            onClick={() => setCategory("all")}
            className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
              category === "all"
                ? "bg-primary text-white shadow-xs dark:text-[#18151B]"
                : "border border-border bg-surface text-ink hover:border-primary hover:text-primary"
            }`}
          >
            {t("allCategories")}
          </button>
          {categories.map((c) => (
            <button
              key={c.slug}
              type="button"
              onClick={() => setCategory(c.slug)}
              className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                category === c.slug
                  ? "bg-primary text-white shadow-xs dark:text-[#18151B]"
                  : "border border-border bg-surface text-ink hover:border-primary hover:text-primary"
              }`}
            >
              {c.name}
            </button>
          ))}
        </div>

        {/* Horizontal Filter Bar (Desktop) & Compact Search + Filter Trigger (Mobile) */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-surface p-3.5 shadow-[var(--shadow-card)]">
          {/* Search Input */}
          <div className="relative min-w-[200px] flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t("searchLabel")}
              className="w-full rounded-xl border border-border bg-bg py-2.5 pl-10 pr-4 text-sm text-ink placeholder:text-ink-soft focus:border-primary focus:outline-none"
            />
          </div>

          {/* Desktop Price + Sort */}
          <div className="hidden items-center gap-2.5 md:flex">
            <select
              aria-label={t("priceRange")}
              value={priceRange}
              onChange={(e) => setPriceRange(e.target.value)}
              className="rounded-xl border border-border bg-bg px-3.5 py-2.5 text-sm font-medium text-ink focus:border-primary focus:outline-none"
            >
              <option value="all">{t("allPrices")}</option>
              <option value="under420">{t("under420")}</option>
              <option value="420to500">{t("from420to500")}</option>
              <option value="above500">{t("above500")}</option>
            </select>

            <select
              aria-label={t("sortBy")}
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="rounded-xl border border-border bg-bg px-3.5 py-2.5 text-sm font-medium text-ink focus:border-primary focus:outline-none"
            >
              <option value="featured">{t("sortFeatured")}</option>
              <option value="newest">{t("sortNewest")}</option>
              <option value="price-asc">{t("sortPriceAsc")}</option>
              <option value="price-desc">{t("sortPriceDesc")}</option>
            </select>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearAll}
                className="rounded-xl px-3 py-2 text-sm font-semibold text-primary hover:bg-primary-soft"
              >
                {t("clearFilters")}
              </button>
            )}
          </div>

          {/* Mobile Bottom Sheet Trigger */}
          <button
            type="button"
            onClick={() => setMobileFilterOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl border border-border bg-bg px-3.5 py-2.5 text-sm font-semibold text-ink md:hidden"
          >
            <SlidersHorizontal className="h-4 w-4 text-primary" />
            <span>{t("filters")}</span>
          </button>
        </div>

        {/* Result Count */}
        <p className="mt-5 text-sm font-medium text-ink-muted">
          {t("showingCount", { shown: filtered.length, total: products.length })}
        </p>

        {/* 15 Cakes Grid: 4 cols desktop, 2-3 tablet, 2 mobile */}
        {filtered.length === 0 ? (
          <div className="mt-6 rounded-3xl border border-border bg-surface p-10 text-center">
            <h2 className="font-heading text-xl font-bold text-ink">
              {t("emptyTitle")}
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-ink-muted">
              {t("emptyDesc")}
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={clearAll}
                className="rounded-full border border-border bg-bg px-5 py-2.5 text-sm font-semibold text-ink"
              >
                {t("clearFilters")}
              </button>
              <Link
                href="/studio"
                className="rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-white dark:text-[#18151B]"
              >
                Cake Studio
              </Link>
            </div>
          </div>
        ) : (
          <div className="mt-5 grid grid-cols-2 gap-3.5 md:grid-cols-3 lg:grid-cols-4 lg:gap-5">
            {filtered.map((product) => (
              <CakeCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </div>

      {/* Mobile Bottom Sheet Filters */}
      <AnimatePresence>
        {mobileFilterOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[65] flex items-end bg-ink/45 backdrop-blur-xs md:hidden"
            onClick={() => setMobileFilterOpen(false)}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label={t("filters")}
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="w-full rounded-t-3xl bg-surface p-5 shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-border pb-3.5">
                <h2 className="font-heading text-lg font-bold text-ink">
                  {t("filters")}
                </h2>
                <button
                  type="button"
                  onClick={() => setMobileFilterOpen(false)}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-border text-ink"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-4 space-y-4">
                <div>
                  <label className="text-xs font-bold text-ink-muted">
                    {t("priceRange")}
                  </label>
                  <select
                    value={priceRange}
                    onChange={(e) => setPriceRange(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-border bg-bg px-3.5 py-2.5 text-sm text-ink"
                  >
                    <option value="all">{t("allPrices")}</option>
                    <option value="under420">{t("under420")}</option>
                    <option value="420to500">{t("from420to500")}</option>
                    <option value="above500">{t("above500")}</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-ink-muted">
                    {t("sortBy")}
                  </label>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-border bg-bg px-3.5 py-2.5 text-sm text-ink"
                  >
                    <option value="featured">{t("sortFeatured")}</option>
                    <option value="newest">{t("sortNewest")}</option>
                    <option value="price-asc">{t("sortPriceAsc")}</option>
                    <option value="price-desc">{t("sortPriceDesc")}</option>
                  </select>
                </div>
              </div>

              <div className="mt-6 flex gap-3">
                <button
                  type="button"
                  onClick={clearAll}
                  className="flex-1 rounded-full border border-border py-3 text-sm font-semibold text-ink"
                >
                  {t("clearFilters")}
                </button>
                <button
                  type="button"
                  onClick={() => setMobileFilterOpen(false)}
                  className="flex-1 rounded-full bg-primary py-3 text-sm font-bold text-white dark:text-[#18151B]"
                >
                  OK ({filtered.length})
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
