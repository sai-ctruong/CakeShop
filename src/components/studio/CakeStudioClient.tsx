"use client";

import { useEffect, useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useSession } from "next-auth/react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Check,
  Palette,
  ShoppingBag,
} from "lucide-react";
import {
  evaluateCustomCake,
  STUDIO_CANDLES,
  STUDIO_CREAM_COLORS,
  STUDIO_CREAMS,
  STUDIO_DIAMETERS,
  STUDIO_FILLINGS,
  STUDIO_FRUITS,
  STUDIO_INSCRIPTION_COLORS,
  STUDIO_SHAPES,
  STUDIO_SPONGES,
  STUDIO_TIERS,
  STUDIO_TOPPINGS,
  type CustomCakeConfiguration,
  type StudioDiameter,
  type StudioShape,
  type StudioTiers,
} from "@/lib/cake-studio-rules";
import { formatVnd } from "@/lib/format";
import { useUiStore } from "@/store/ui-store";
import { CakeCanvasPreview } from "./CakeCanvasPreview";
import type { AppLocale } from "@/lib/constants";

interface SavedDesignRow {
  id: string;
  title: string;
  shape: StudioShape;
  diameterCm: number;
  tiers: number;
  spongeFlavor: string;
  fillingFlavor: string;
  creamType: string;
  creamColorHex: string;
  borderStyle: string;
  decorationStyle: string;
  toppings: string[];
  fruits: string[];
  flowers: string[];
  candles: string[];
  inscriptionText: string | null;
  inscriptionColorHex: string;
  notes: string | null;
  estimatedPriceVnd: number;
}

const DEFAULT_CONFIG: CustomCakeConfiguration = {
  title: "",
  shape: "ROUND",
  diameterCm: 16,
  tiers: 1,
  spongeFlavor: "madagascar-vanilla",
  fillingFlavor: "strawberry-compote",
  creamType: "chantilly",
  creamColorHex: "#DFB8BE",
  borderStyle: "smooth",
  toppings: ["macarons"],
  fruits: ["strawberries"],
  flowers: [],
  candles: [],
  inscriptionText: "Happy Birthday",
  inscriptionColorHex: "#34241F",
  decorationStyle: "minimalist-french",
  referenceImageUrl: null,
  notes: "",
};

export function CakeStudioClient() {
  const t = useTranslations("studio");
  const locale = useLocale() as AppLocale;
  const { data: session } = useSession();

  const addToCart = useUiStore((s) => s.addToCart);
  const showToast = useUiStore((s) => s.showToast);

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [viewMode, setViewMode] = useState<"top" | "angle">("top");
  const [config, setConfig] = useState<CustomCakeConfiguration>(DEFAULT_CONFIG);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [savedDesigns, setSavedDesigns] = useState<SavedDesignRow[]>([]);
  const [saving, setSaving] = useState(false);

  const evaluation = useMemo(() => evaluateCustomCake(config), [config]);

  const loadSaved = async () => {
    const res = await fetch("/api/studio/designs", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setSavedDesigns(data.designs ?? []);
    }
  };

  useEffect(() => {
    loadSaved();
  }, [session?.user?.id]);

  const toggleMulti = (
    field: "toppings" | "fruits" | "candles",
    code: string,
    max: number
  ) => {
    setConfig((prev) => {
      const current = prev[field];
      if (current.includes(code)) {
        return { ...prev, [field]: current.filter((c) => c !== code) };
      }
      if (current.length >= max) return prev;
      return { ...prev, [field]: [...current, code] };
    });
  };

  const handleSelectTier = (count: StudioTiers) => {
    setConfig((prev) => ({
      ...prev,
      tiers: count,
      // Auto-upgrade diameter & cream so casual users don't get stuck on structural errors
      diameterCm: count === 2 && prev.diameterCm < 16 ? 16 : prev.diameterCm,
      creamType:
        count >= 2 && prev.creamType === "chantilly"
          ? "swiss-buttercream"
          : prev.creamType,
    }));
  };

  const persistDesign = async (): Promise<string | null> => {
    if (!evaluation.valid) {
      showToast(t("validationErrorTitle"));
      return null;
    }
    setSaving(true);
    try {
      const payload = {
        ...config,
        title:
          config.title?.trim() ||
          (locale === "vi"
            ? `Bánh thiết kế ${config.diameterCm}cm`
            : `Custom ${config.diameterCm}cm Cake`),
        requestQuote: false,
      };
      const url = editingId
        ? `/api/studio/designs/${editingId}`
        : "/api/studio/designs";
      const method = editingId ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast(data.error || "Could not save design");
        return null;
      }
      const id = data.design.id as string;
      setEditingId(id);
      await loadSaved();
      return id;
    } finally {
      setSaving(false);
    }
  };

  const handleSaveOnly = async () => {
    const id = await persistDesign();
    if (id) showToast(t("savedSuccess"));
  };

  const handleAddToCart = async (e: React.MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const id = await persistDesign();
    if (!id) return;

    const ok = await addToCart({
      customCakeId: id,
      quantity: 1,
      inscriptionText: config.inscriptionText || undefined,
      flyImageUrl: "/images/brand/studio-craft.jpg",
      flyOrigin: {
        x: rect.left + rect.width / 2,
        y: rect.top + rect.height / 2,
      },
      displayTitle:
        config.title?.trim() ||
        (locale === "vi"
          ? `Bánh thiết kế ${config.diameterCm}cm`
          : `Custom ${config.diameterCm}cm Cake`),
    });
    if (ok) {
      showToast(
        locale === "vi"
          ? "Đã thêm bánh tự thiết kế vào giỏ hàng!"
          : "Added your custom cake to cart!"
      );
    }
  };

  const loadIntoEditor = (d: SavedDesignRow) => {
    setEditingId(d.id);
    setConfig({
      title: d.title,
      shape: d.shape,
      diameterCm: d.diameterCm as StudioDiameter,
      tiers: Math.min(2, d.tiers) as StudioTiers,
      spongeFlavor: d.spongeFlavor,
      fillingFlavor: d.fillingFlavor,
      creamType: d.creamType,
      creamColorHex: d.creamColorHex,
      borderStyle: d.borderStyle,
      decorationStyle: d.decorationStyle,
      toppings: Array.isArray(d.toppings) ? d.toppings : [],
      fruits: Array.isArray(d.fruits) ? d.fruits : [],
      flowers: Array.isArray(d.flowers) ? d.flowers : [],
      candles: Array.isArray(d.candles) ? d.candles : [],
      inscriptionText: d.inscriptionText ?? "",
      inscriptionColorHex: d.inscriptionColorHex,
      referenceImageUrl: null,
      notes: d.notes ?? "",
    });
    setStep(1);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const steps: Array<{ id: 1 | 2 | 3 | 4; label: string }> = [
    { id: 1, label: t("step1") },
    { id: 2, label: t("step2") },
    { id: 3, label: t("step3") },
    { id: 4, label: t("step4") },
  ];

  const shapeLabel = STUDIO_SHAPES.find((s) => s.code === config.shape);
  const spongeLabel = STUDIO_SPONGES.find((s) => s.code === config.spongeFlavor);
  const fillingLabel = STUDIO_FILLINGS.find((f) => f.code === config.fillingFlavor);
  const creamLabel = STUDIO_CREAMS.find((c) => c.code === config.creamType);
  const colorLabel = STUDIO_CREAM_COLORS.find(
    (c) => c.hex?.toLowerCase() === config.creamColorHex.toLowerCase()
  );

  return (
    <div className="bg-bg py-8 sm:py-10">
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
        {/* Heading */}
        <div className="pb-6">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-soft px-3.5 py-1 text-xs font-bold text-primary">
            <Palette className="h-3.5 w-3.5" />
            Cake Studio · 4 {locale === "vi" ? "bước" : "steps"}
          </span>
          <h1 className="mt-2.5 font-heading text-3xl font-extrabold text-ink sm:text-4xl">
            {t("title")}
          </h1>
          <p className="mt-1.5 max-w-2xl text-[15px] text-ink-muted sm:text-base">
            {t("subtitle")}
          </p>
        </div>

        {/* 4-Step Progress Bar */}
        <div className="mb-6 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {steps.map((s) => {
            const active = step === s.id;
            const completed = step > s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setStep(s.id)}
                className={`flex items-center justify-center gap-2 rounded-2xl border px-3.5 py-3 text-xs font-bold transition-all sm:text-sm ${
                  active
                    ? "border-primary bg-primary text-white shadow-sm dark:text-[#18151B]"
                    : completed
                    ? "border-secondary bg-primary-soft text-primary"
                    : "border-border bg-surface text-ink-muted hover:border-secondary hover:text-ink"
                }`}
              >
                {completed && <Check className="h-4 w-4 shrink-0" />}
                <span className="truncate">{s.label}</span>
              </button>
            );
          })}
        </div>

        <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
          {/* Left Sticky Live Preview */}
          <div className="lg:sticky lg:top-24 lg:col-span-5">
            <div className="rounded-3xl border border-border bg-surface p-5 shadow-[var(--shadow-card)]">
              <div className="mb-3.5 flex items-center justify-between gap-2">
                <div className="inline-flex rounded-full border border-border bg-bg p-1 text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => setViewMode("top")}
                    className={`rounded-full px-3.5 py-1.5 transition-colors ${
                      viewMode === "top"
                        ? "bg-primary text-white dark:text-[#18151B]"
                        : "text-ink-muted hover:text-ink"
                    }`}
                  >
                    {t("previewTop")}
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode("angle")}
                    className={`rounded-full px-3.5 py-1.5 transition-colors ${
                      viewMode === "angle"
                        ? "bg-primary text-white dark:text-[#18151B]"
                        : "text-ink-muted hover:text-ink"
                    }`}
                  >
                    {t("previewAngle")}
                  </button>
                </div>
                <span className="rounded-full bg-bg-subtle px-3 py-1 text-xs font-bold text-ink tabular-nums">
                  {config.diameterCm}cm · {config.tiers}{" "}
                  {locale === "vi" ? "tầng" : "tier"}
                </span>
              </div>

              <div className="overflow-hidden rounded-2xl border border-border">
                <CakeCanvasPreview config={config} viewMode={viewMode} />
              </div>

              {/* Live Price Bar */}
              <div className="mt-4 flex items-center justify-between rounded-2xl bg-primary-soft px-4 py-3.5">
                <span className="text-sm font-semibold text-ink">
                  {t("estimatedPrice")}
                </span>
                <span
                  data-testid="studio-live-price"
                  className="text-2xl font-extrabold text-primary tabular-nums"
                >
                  {formatVnd(evaluation.estimatedPriceVnd, locale)}
                </span>
              </div>

              <p className="mt-3 text-xs leading-relaxed text-ink-muted">
                {t("disclaimer")}
              </p>

              {/* Validation Alert */}
              {!evaluation.valid && (
                <div
                  role="alert"
                  className="mt-3 rounded-2xl border border-[var(--danger)]/40 bg-[var(--danger)]/10 p-3.5 text-xs text-[var(--danger)]"
                >
                  <p className="flex items-center gap-1.5 font-bold">
                    <AlertTriangle className="h-4 w-4" />
                    {t("validationErrorTitle")}
                  </p>
                  <ul className="mt-1 list-disc space-y-0.5 pl-4">
                    {evaluation.issues.map((iss) => (
                      <li key={iss.code}>
                        {locale === "vi" ? iss.messageVi : iss.messageEn}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>

          {/* Right 4-Step Controls */}
          <div className="lg:col-span-7">
            <div className="rounded-3xl border border-border bg-surface p-6 shadow-[var(--shadow-card)] sm:p-7">
              {/* STEP 1: Shape & Size */}
              {step === 1 && (
                <div className="space-y-6">
                  <div>
                    <h2 className="font-heading text-lg font-bold text-ink">
                      {t("shape")}
                    </h2>
                    <div className="mt-3 grid gap-3 sm:grid-cols-3">
                      {STUDIO_SHAPES.map((s) => {
                        const active = config.shape === s.code;
                        return (
                          <button
                            key={s.code}
                            type="button"
                            onClick={() =>
                              setConfig((p) => ({
                                ...p,
                                shape: s.code as StudioShape,
                              }))
                            }
                            className={`rounded-2xl border-2 p-4 text-left transition-all ${
                              active
                                ? "border-primary bg-primary-soft"
                                : "border-border bg-bg hover:border-secondary"
                            }`}
                          >
                            <div className="text-sm font-bold text-ink">
                              {locale === "vi" ? s.labelVi : s.labelEn}
                            </div>
                            <div className="mt-1 text-xs font-semibold text-primary">
                              {s.priceDeltaVnd > 0
                                ? `+${formatVnd(s.priceDeltaVnd, locale)}`
                                : locale === "vi"
                                ? "Tiêu chuẩn"
                                : "Standard"}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <h2 className="font-heading text-lg font-bold text-ink">
                      {t("diameter")}
                    </h2>
                    <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                      {STUDIO_DIAMETERS.map((d) => {
                        const active = config.diameterCm === d.cm;
                        return (
                          <button
                            key={d.cm}
                            type="button"
                            onClick={() =>
                              setConfig((p) => ({ ...p, diameterCm: d.cm }))
                            }
                            className={`rounded-2xl border-2 p-3.5 text-left transition-all ${
                              active
                                ? "border-primary bg-primary-soft"
                                : "border-border bg-bg hover:border-secondary"
                            }`}
                          >
                            <div className="text-lg font-extrabold text-ink">
                              {d.cm} cm
                            </div>
                            <div className="text-xs text-ink-muted">
                              {locale === "vi" ? d.servingsVi : d.servingsEn}
                            </div>
                            <div className="mt-1.5 text-xs font-bold text-primary tabular-nums">
                              {formatVnd(d.basePriceVnd, locale)}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <h2 className="font-heading text-lg font-bold text-ink">
                      {t("tiers")}
                    </h2>
                    <div className="mt-3 grid grid-cols-2 gap-3">
                      {STUDIO_TIERS.filter((tr) => tr.count <= 2).map((tr) => {
                        const active = config.tiers === tr.count;
                        return (
                          <button
                            key={tr.count}
                            type="button"
                            onClick={() => handleSelectTier(tr.count)}
                            className={`rounded-2xl border-2 p-4 text-left transition-all ${
                              active
                                ? "border-primary bg-primary-soft"
                                : "border-border bg-bg hover:border-secondary"
                            }`}
                          >
                            <div className="text-sm font-bold text-ink">
                              {locale === "vi" ? tr.labelVi : tr.labelEn}
                            </div>
                            <div className="mt-1 text-xs font-semibold text-primary tabular-nums">
                              {tr.surchargeVnd > 0
                                ? `+${formatVnd(tr.surchargeVnd, locale)}`
                                : locale === "vi"
                                ? "Tiêu chuẩn"
                                : "Standard"}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 2: Flavor & Cream Color */}
              {step === 2 && (
                <div className="space-y-6">
                  <div>
                    <h2 className="font-heading text-lg font-bold text-ink">
                      {t("sponge")}
                    </h2>
                    <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                      {STUDIO_SPONGES.map((sp) => {
                        const active = config.spongeFlavor === sp.code;
                        return (
                          <button
                            key={sp.code}
                            type="button"
                            onClick={() =>
                              setConfig((p) => ({ ...p, spongeFlavor: sp.code }))
                            }
                            className={`flex items-center justify-between rounded-2xl border-2 p-3.5 text-left transition-all ${
                              active
                                ? "border-primary bg-primary-soft"
                                : "border-border bg-bg hover:border-secondary"
                            }`}
                          >
                            <span className="flex items-center gap-2.5 text-sm font-semibold text-ink">
                              <span
                                className="h-5 w-5 shrink-0 rounded-full border border-border"
                                style={{ backgroundColor: sp.hex }}
                              />
                              {locale === "vi" ? sp.labelVi : sp.labelEn}
                            </span>
                            {sp.priceDeltaVnd > 0 && (
                              <span className="text-xs font-bold text-primary tabular-nums">
                                +{formatVnd(sp.priceDeltaVnd, locale)}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <h2 className="font-heading text-lg font-bold text-ink">
                      {t("filling")}
                    </h2>
                    <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                      {STUDIO_FILLINGS.map((fi) => {
                        const active = config.fillingFlavor === fi.code;
                        return (
                          <button
                            key={fi.code}
                            type="button"
                            onClick={() =>
                              setConfig((p) => ({ ...p, fillingFlavor: fi.code }))
                            }
                            className={`flex items-center justify-between rounded-2xl border-2 p-3.5 text-left transition-all ${
                              active
                                ? "border-primary bg-primary-soft"
                                : "border-border bg-bg hover:border-secondary"
                            }`}
                          >
                            <span className="flex items-center gap-2.5 text-sm font-semibold text-ink">
                              <span
                                className="h-5 w-5 shrink-0 rounded-full border border-border"
                                style={{ backgroundColor: fi.hex }}
                              />
                              {locale === "vi" ? fi.labelVi : fi.labelEn}
                            </span>
                            <span className="text-xs font-bold text-primary tabular-nums">
                              +{formatVnd(fi.priceDeltaVnd, locale)}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <h2 className="font-heading text-lg font-bold text-ink">
                      {t("cream")}
                    </h2>
                    <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                      {STUDIO_CREAMS.map((cr) => {
                        const active = config.creamType === cr.code;
                        return (
                          <button
                            key={cr.code}
                            type="button"
                            onClick={() =>
                              setConfig((p) => ({ ...p, creamType: cr.code }))
                            }
                            className={`flex items-center justify-between rounded-2xl border-2 p-3.5 text-left text-sm transition-all ${
                              active
                                ? "border-primary bg-primary-soft font-bold text-ink"
                                : "border-border bg-bg font-medium text-ink hover:border-secondary"
                            }`}
                          >
                            <span>
                              {locale === "vi" ? cr.labelVi : cr.labelEn}
                            </span>
                            {cr.priceDeltaVnd > 0 && (
                              <span className="text-xs font-bold text-primary">
                                +{formatVnd(cr.priceDeltaVnd, locale)}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <h2 className="font-heading text-lg font-bold text-ink">
                      {t("creamColor")}
                    </h2>
                    <div className="mt-3 flex flex-wrap gap-2.5">
                      {STUDIO_CREAM_COLORS.map((c) => {
                        const active =
                          config.creamColorHex.toLowerCase() ===
                          c.hex?.toLowerCase();
                        return (
                          <button
                            key={c.code}
                            type="button"
                            onClick={() =>
                              setConfig((p) => ({
                                ...p,
                                creamColorHex: c.hex || "#F7F1E5",
                              }))
                            }
                            className={`flex items-center gap-2 rounded-full border-2 px-3.5 py-2 text-xs font-semibold transition-all ${
                              active
                                ? "border-primary bg-primary-soft text-ink"
                                : "border-border bg-bg text-ink-muted hover:border-secondary hover:text-ink"
                            }`}
                          >
                            <span
                              className="h-5 w-5 rounded-full border border-border shadow-xs"
                              style={{ backgroundColor: c.hex }}
                            />
                            <span>{locale === "vi" ? c.labelVi : c.labelEn}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 3: Toppings & Cake Message */}
              {step === 3 && (
                <div className="space-y-6">
                  <div>
                    <h2 className="font-heading text-lg font-bold text-ink">
                      {t("toppings")}
                    </h2>
                    <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                      {STUDIO_TOPPINGS.map((item) => {
                        const checked = config.toppings.includes(item.code);
                        return (
                          <button
                            key={item.code}
                            type="button"
                            onClick={() => toggleMulti("toppings", item.code, 3)}
                            className={`flex items-center justify-between rounded-2xl border-2 p-3.5 text-left text-sm transition-all ${
                              checked
                                ? "border-primary bg-primary-soft font-bold text-ink"
                                : "border-border bg-bg font-medium text-ink hover:border-secondary"
                            }`}
                          >
                            <span className="flex items-center gap-2">
                              {checked && <Check className="h-4 w-4 text-primary" />}
                              {locale === "vi" ? item.labelVi : item.labelEn}
                            </span>
                            <span className="text-xs font-bold text-primary tabular-nums">
                              +{formatVnd(item.priceDeltaVnd, locale)}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <h2 className="font-heading text-lg font-bold text-ink">
                      {t("fruits")}
                    </h2>
                    <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                      {STUDIO_FRUITS.map((item) => {
                        const checked = config.fruits.includes(item.code);
                        return (
                          <button
                            key={item.code}
                            type="button"
                            onClick={() => toggleMulti("fruits", item.code, 3)}
                            className={`flex items-center justify-between rounded-2xl border-2 p-3.5 text-left text-sm transition-all ${
                              checked
                                ? "border-primary bg-primary-soft font-bold text-ink"
                                : "border-border bg-bg font-medium text-ink hover:border-secondary"
                            }`}
                          >
                            <span className="flex items-center gap-2">
                              {checked && <Check className="h-4 w-4 text-primary" />}
                              {locale === "vi" ? item.labelVi : item.labelEn}
                            </span>
                            <span className="text-xs font-bold text-primary tabular-nums">
                              +{formatVnd(item.priceDeltaVnd, locale)}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <h2 className="font-heading text-lg font-bold text-ink">
                      {t("candles")}
                    </h2>
                    <div className="mt-3 grid gap-2.5 sm:grid-cols-3">
                      {STUDIO_CANDLES.map((item) => {
                        const checked = config.candles.includes(item.code);
                        return (
                          <button
                            key={item.code}
                            type="button"
                            onClick={() => toggleMulti("candles", item.code, 2)}
                            className={`rounded-2xl border-2 p-3 text-left text-xs transition-all ${
                              checked
                                ? "border-primary bg-primary-soft font-bold text-ink"
                                : "border-border bg-bg font-medium text-ink hover:border-secondary"
                            }`}
                          >
                            <div>{locale === "vi" ? item.labelVi : item.labelEn}</div>
                            <div className="mt-1 font-bold text-primary">
                              +{formatVnd(item.priceDeltaVnd, locale)}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between">
                      <label
                        htmlFor="studio-inscription"
                        className="font-heading text-lg font-bold text-ink"
                      >
                        {t("inscription")}
                      </label>
                      <span className="text-xs font-semibold text-ink-muted tabular-nums">
                        {config.inscriptionText.length}/
                        {evaluation.maxInscriptionChars}
                      </span>
                    </div>
                    <input
                      id="studio-inscription"
                      type="text"
                      maxLength={evaluation.maxInscriptionChars}
                      value={config.inscriptionText}
                      onChange={(e) =>
                        setConfig((p) => ({
                          ...p,
                          inscriptionText: e.target.value,
                        }))
                      }
                      placeholder={t("inscriptionPlaceholder")}
                      className="mt-2 w-full rounded-xl border border-border bg-bg px-4 py-3 text-sm text-ink placeholder:text-ink-soft focus:border-primary focus:outline-none"
                    />

                    <div className="mt-3">
                      <p className="text-xs font-bold text-ink-muted">
                        {t("inscriptionColor")}
                      </p>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {STUDIO_INSCRIPTION_COLORS.map((c) => {
                          const active =
                            config.inscriptionColorHex.toLowerCase() ===
                            c.hex?.toLowerCase();
                          return (
                            <button
                              key={c.code}
                              type="button"
                              onClick={() =>
                                setConfig((p) => ({
                                  ...p,
                                  inscriptionColorHex: c.hex || "#34241F",
                                }))
                              }
                              className={`flex items-center gap-1.5 rounded-full border-2 px-3 py-1.5 text-xs font-semibold ${
                                active
                                  ? "border-primary bg-primary-soft text-ink"
                                  : "border-border bg-bg text-ink-muted"
                              }`}
                            >
                              <span
                                className="h-3.5 w-3.5 rounded-full border border-border"
                                style={{ backgroundColor: c.hex }}
                              />
                              {locale === "vi" ? c.labelVi : c.labelEn}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 4: Review, Price & Add to Cart */}
              {step === 4 && (
                <div className="space-y-5">
                  <h2 className="font-heading text-xl font-extrabold text-ink">
                    {t("summaryTitle")}
                  </h2>

                  <div className="grid gap-3 rounded-2xl border border-border bg-bg p-4 text-sm sm:grid-cols-2">
                    <div>
                      <span className="text-xs text-ink-muted">{t("shape")} & {t("diameter")}</span>
                      <p className="font-bold text-ink">
                        {locale === "vi" ? shapeLabel?.labelVi : shapeLabel?.labelEn} ·{" "}
                        {config.diameterCm}cm ({config.tiers}{" "}
                        {locale === "vi" ? "tầng" : "tier"})
                      </p>
                    </div>
                    <div>
                      <span className="text-xs text-ink-muted">{t("sponge")}</span>
                      <p className="font-bold text-ink">
                        {locale === "vi" ? spongeLabel?.labelVi : spongeLabel?.labelEn}
                      </p>
                    </div>
                    <div>
                      <span className="text-xs text-ink-muted">{t("filling")}</span>
                      <p className="font-bold text-ink">
                        {locale === "vi" ? fillingLabel?.labelVi : fillingLabel?.labelEn}
                      </p>
                    </div>
                    <div>
                      <span className="text-xs text-ink-muted">{t("cream")} & {t("creamColor")}</span>
                      <p className="font-bold text-ink">
                        {locale === "vi" ? creamLabel?.labelVi : creamLabel?.labelEn} ·{" "}
                        {locale === "vi" ? colorLabel?.labelVi : colorLabel?.labelEn}
                      </p>
                    </div>
                    <div className="sm:col-span-2">
                      <span className="text-xs text-ink-muted">{t("inscription")}</span>
                      <p className="font-bold text-primary">
                        {config.inscriptionText.trim()
                          ? `“${config.inscriptionText.trim()}”`
                          : locale === "vi"
                          ? "(Không viết chữ)"
                          : "(No message)"}
                      </p>
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="text-xs font-bold text-ink-muted">
                        {t("designTitleLabel")}
                      </label>
                      <input
                        type="text"
                        value={config.title ?? ""}
                        onChange={(e) =>
                          setConfig((p) => ({ ...p, title: e.target.value }))
                        }
                        placeholder={t("designTitlePlaceholder")}
                        className="mt-1.5 w-full rounded-xl border border-border bg-bg px-3.5 py-2.5 text-sm text-ink focus:border-primary focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-ink-muted">
                        {t("notes")}
                      </label>
                      <input
                        type="text"
                        value={config.notes ?? ""}
                        onChange={(e) =>
                          setConfig((p) => ({ ...p, notes: e.target.value }))
                        }
                        className="mt-1.5 w-full rounded-xl border border-border bg-bg px-3.5 py-2.5 text-sm text-ink focus:border-primary focus:outline-none"
                      />
                    </div>
                  </div>

                  {/* Final Price & Primary Actions */}
                  <div className="flex flex-col gap-3 border-t border-border pt-5 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="text-xs font-semibold text-ink-muted">
                        {t("estimatedPrice")}
                      </p>
                      <p className="text-3xl font-extrabold text-primary tabular-nums">
                        {formatVnd(evaluation.estimatedPriceVnd, locale)}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2.5">
                      <button
                        type="button"
                        disabled={saving || !evaluation.valid}
                        onClick={handleSaveOnly}
                        className="inline-flex items-center gap-2 rounded-full border border-border bg-bg px-5 py-3 text-sm font-bold text-ink transition-colors hover:border-primary hover:text-primary disabled:opacity-50"
                      >
                        <Bookmark className="h-4 w-4" />
                        <span>{t("saveDesign")}</span>
                      </button>
                      <button
                        type="button"
                        disabled={saving || !evaluation.valid}
                        onClick={handleAddToCart}
                        className="inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-primary-hover disabled:opacity-50 dark:text-[#18151B]"
                      >
                        <ShoppingBag className="h-4 w-4" />
                        <span>{t("addToCart")}</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Step Footer Navigation */}
              <div className="mt-7 flex items-center justify-between border-t border-border pt-5">
                <button
                  type="button"
                  disabled={step === 1}
                  onClick={() =>
                    setStep((s) => (s > 1 ? ((s - 1) as 1 | 2 | 3 | 4) : s))
                  }
                  className="inline-flex items-center gap-1.5 rounded-full border border-border bg-bg px-4 py-2.5 text-sm font-semibold text-ink transition-colors hover:border-primary disabled:opacity-40"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span>{t("prevStep")}</span>
                </button>

                {step < 4 ? (
                  <button
                    type="button"
                    onClick={() => setStep((s) => (s + 1) as 1 | 2 | 3 | 4)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-primary px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-primary-hover dark:text-[#18151B]"
                  >
                    <span>{t("nextStep")}</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={saving || !evaluation.valid}
                    onClick={handleAddToCart}
                    className="inline-flex items-center gap-1.5 rounded-full bg-primary px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-primary-hover disabled:opacity-50 dark:text-[#18151B]"
                  >
                    <ShoppingBag className="h-4 w-4" />
                    <span>{t("addToCart")}</span>
                  </button>
                )}
              </div>
            </div>

            {/* Saved Designs Shelf */}
            {savedDesigns.length > 0 && (
              <div className="mt-6 rounded-3xl border border-border bg-surface p-5 shadow-[var(--shadow-card)]">
                <h3 className="font-heading text-base font-bold text-ink">
                  {t("mySavedDesigns")} ({savedDesigns.length})
                </h3>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  {savedDesigns.slice(0, 4).map((d) => (
                    <div
                      key={d.id}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-bg p-3.5"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-ink">
                          {d.title}
                        </p>
                        <p className="text-xs text-ink-muted">
                          {d.diameterCm}cm · {formatVnd(d.estimatedPriceVnd, locale)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => loadIntoEditor(d)}
                        className="shrink-0 rounded-full border border-primary/40 bg-primary-soft px-3 py-1.5 text-xs font-bold text-primary hover:bg-primary hover:text-white dark:hover:text-[#18151B]"
                      >
                        {t("editSaved")}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
