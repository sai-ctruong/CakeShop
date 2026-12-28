"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Plus, X } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { useUiStore } from "@/store/ui-store";
import { formatVnd } from "@/lib/format";
import type { AppLocale } from "@/lib/constants";

interface QuickViewProduct {
  id: string;
  slug: string;
  sku: string;
  basePriceVnd: number;
  preparationHours: number;
  isAvailable: boolean;
  maxInscriptionChars: number;
  translations: Array<{
    locale: string;
    name: string;
    shortDescription: string;
    spongeType: string;
    creamType: string;
  }>;
  images: Array<{ url: string; altVi: string; altEn: string }>;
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

export function QuickViewModal() {
  const locale = useLocale() as AppLocale;
  const t = useTranslations("product");
  const tShop = useTranslations("shop");

  const slug = useUiStore((s) => s.quickViewSlug);
  const setSlug = useUiStore((s) => s.setQuickViewSlug);
  const addToCart = useUiStore((s) => s.addToCart);

  const [product, setProduct] = useState<QuickViewProduct | null>(null);
  const [loading, setLoading] = useState(false);
  const [selectedVariantId, setSelectedVariantId] = useState<string>("");
  const [activeImgIdx, setActiveImgIdx] = useState(0);
  const [inscription, setInscription] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!slug) {
      setProduct(null);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setActiveImgIdx(0);
    setInscription("");
    fetch(`/api/products/${slug}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (cancelled || !data?.product) return;
        setProduct(data.product);
        setSelectedVariantId(data.product.variants?.[0]?.id || "");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSlug(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      cancelled = true;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [slug, setSlug]);

  const tr = product?.translations.find((x) => x.locale === locale) ?? product?.translations[0];
  const selectedVariant =
    product?.variants.find((v) => v.id === selectedVariantId) ?? product?.variants[0];

  const handleAdd = async (e: React.MouseEvent<HTMLButtonElement>) => {
    if (!product) return;
    setSubmitting(true);
    const rect = e.currentTarget.getBoundingClientRect();
    const ok = await addToCart({
      productId: product.id,
      variantId: selectedVariant?.id,
      quantity: 1,
      inscriptionText: inscription.trim() || undefined,
      flyImageUrl: product.images[0]?.url,
      flyOrigin: { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 },
      displayTitle: tr?.name,
    });
    setSubmitting(false);
    if (ok) setSlug(null);
  };

  return (
    <AnimatePresence>
      {slug && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => setSlug(null)}
          className="fixed inset-0 z-[70] flex items-center justify-center bg-ink/50 p-4 backdrop-blur-xs"
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={tr?.name || "Quick view"}
            initial={{ opacity: 0, y: 20, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.98 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="relative max-h-[90vh] w-full max-w-4xl overflow-y-auto bg-surface shadow-[var(--shadow-float)]"
          >
            <button
              type="button"
              onClick={() => setSlug(null)}
              aria-label="Close quick view"
              className="absolute right-4 top-4 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-surface/90 text-ink shadow-xs hover:bg-bg-subtle"
            >
              <X className="h-4 w-4" strokeWidth={1.5} />
            </button>

            {loading || !product ? (
              <div className="grid grid-cols-1 md:grid-cols-2">
                <div className="aspect-[3/4] animate-pulse bg-bg-subtle" />
                <div className="space-y-4 p-8">
                  <div className="h-8 w-2/3 animate-pulse bg-bg-subtle" />
                  <div className="h-4 w-full animate-pulse bg-bg-subtle" />
                  <div className="h-24 w-full animate-pulse bg-bg-subtle" />
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2">
                {/* Gallery */}
                <div className="flex flex-col bg-bg-subtle">
                  <div className="aspect-[3/4] w-full overflow-hidden">
                    <img
                      src={product.images[activeImgIdx]?.url || product.images[0]?.url}
                      alt={
                        locale === "vi"
                          ? product.images[activeImgIdx]?.altVi || tr?.name
                          : product.images[activeImgIdx]?.altEn || tr?.name
                      }
                      className="cake-photo h-full w-full object-cover"
                    />
                  </div>
                  {product.images.length > 1 && (
                    <div className="flex gap-2 p-3">
                      {product.images.map((img, i) => (
                        <button
                          key={img.url}
                          type="button"
                          onClick={() => setActiveImgIdx(i)}
                          className={`h-16 w-14 overflow-hidden border transition-all ${
                            activeImgIdx === i
                              ? "border-ink opacity-100"
                              : "border-transparent opacity-60 hover:opacity-100"
                          }`}
                        >
                          <img
                            src={img.url}
                            alt=""
                            className="h-full w-full object-cover"
                          />
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Details */}
                <div className="flex flex-col justify-between p-6 sm:p-8">
                  <div>
                    <p className="text-xs text-ink-soft">
                      {t("sku")}: {product.sku} ·{" "}
                      {tShop("prepTime", { hours: product.preparationHours })}
                    </p>
                    <h2 className="mt-2 font-editorial text-3xl text-ink">
                      {tr?.name}
                    </h2>
                    <p className="mt-2 text-xl font-medium text-accent-strong tabular-nums">
                      {formatVnd(
                        selectedVariant?.priceVnd ?? product.basePriceVnd,
                        locale
                      )}
                    </p>
                    <p className="mt-3 text-sm leading-relaxed text-ink-muted">
                      {tr?.shortDescription}
                    </p>

                    <div className="mt-5 grid grid-cols-2 gap-3 bg-bg-subtle p-3.5 text-xs">
                      <div>
                        <span className="text-ink-soft">{t("spongeLabel")}</span>
                        <p className="mt-0.5 font-medium text-ink">{tr?.spongeType}</p>
                      </div>
                      <div>
                        <span className="text-ink-soft">{t("creamLabel")}</span>
                        <p className="mt-0.5 font-medium text-ink">{tr?.creamType}</p>
                      </div>
                    </div>

                    {/* Variant Picker */}
                    {product.variants.length > 0 && (
                      <div className="mt-5">
                        <label className="text-xs font-medium text-ink">
                          {t("selectSize")}
                        </label>
                        <div className="mt-2 grid grid-cols-1 gap-2">
                          {product.variants.map((v) => (
                            <button
                              key={v.id}
                              type="button"
                              onClick={() => setSelectedVariantId(v.id)}
                              className={`flex items-center justify-between border px-3.5 py-2.5 text-left text-xs transition-colors ${
                                selectedVariantId === v.id
                                  ? "border-ink bg-ink text-bg"
                                  : "border-border text-ink hover:border-ink-muted"
                              }`}
                            >
                              <span>
                                <strong>{v.sizeCm}cm</strong> ·{" "}
                                {locale === "vi"
                                  ? `${v.servingsLabelVi} · ${v.flavorLabelVi}`
                                  : `${v.servingsLabelEn} · ${v.flavorLabelEn}`}
                              </span>
                              <span className="font-medium tabular-nums">
                                {formatVnd(v.priceVnd, locale)}
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Inscription */}
                    <div className="mt-4">
                      <label className="text-xs font-medium text-ink">
                        {t("inscriptionLabel")}
                      </label>
                      <input
                        type="text"
                        maxLength={product.maxInscriptionChars}
                        value={inscription}
                        onChange={(e) => setInscription(e.target.value)}
                        placeholder={t("inscriptionPlaceholder")}
                        className="mt-1.5 w-full border border-border bg-bg px-3 py-2 text-sm text-ink focus:border-accent-strong focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="mt-6 flex flex-col gap-2.5">
                    <button
                      type="button"
                      disabled={!product.isAvailable || submitting}
                      onClick={handleAdd}
                      className="flex w-full items-center justify-center gap-2 rounded-full bg-ink px-6 py-3.5 text-sm font-medium text-bg transition-colors hover:bg-accent-strong disabled:opacity-50"
                    >
                      <Plus className="h-4 w-4" strokeWidth={1.5} />
                      <span>{t("addToCart")}</span>
                    </button>
                    <Link
                      href={`/products/${product.slug}`}
                      onClick={() => setSlug(null)}
                      className="inline-flex items-center justify-center gap-1.5 py-2 text-xs font-medium text-ink-muted hover:text-ink"
                    >
                      <span>{tShop("viewDetails")}</span>
                      <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.5} />
                    </Link>
                  </div>
                </div>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
