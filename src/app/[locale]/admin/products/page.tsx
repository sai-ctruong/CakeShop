"use client";

import { useEffect, useState } from "react";
import { useLocale } from "next-intl";
import { FileSpreadsheet, Plus, Upload, X } from "lucide-react";
import { formatVnd } from "@/lib/format";
import type { AppLocale } from "@/lib/constants";

interface AdminProduct {
  id: string;
  sku: string;
  slug: string;
  categoryId: string;
  basePriceVnd: number;
  preparationHours: number;
  isAvailable: boolean;
  isFeatured: boolean;
  isSeasonal: boolean;
  translations: Array<{
    locale: string;
    name: string;
    shortDescription: string;
    ingredients: string;
  }>;
  images: Array<{ id: string; url: string; isPrimary: boolean }>;
  variants: Array<{
    id: string;
    sizeCm: number;
    flavorLabelVi: string;
    priceVnd: number;
    isAvailable: boolean;
  }>;
}

interface AdminCategory {
  id: string;
  slug: string;
  translations: Array<{ locale: string; name: string }>;
}

export default function AdminProductsPage() {
  const locale = useLocale() as AppLocale;
  const isVi = locale === "vi";

  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<AdminProduct | null>(null);
  const [creating, setCreating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Edit fields
  const [nameVi, setNameVi] = useState("");
  const [nameEn, setNameEn] = useState("");
  const [basePriceVnd, setBasePriceVnd] = useState(420000);
  const [prepHours, setPrepHours] = useState(4);
  const [isAvailable, setIsAvailable] = useState(true);
  const [isFeatured, setIsFeatured] = useState(false);
  const [isSeasonal, setIsSeasonal] = useState(false);
  const [ingredientsVi, setIngredientsVi] = useState("");
  const [primaryImageUrl, setPrimaryImageUrl] = useState("");
  const [variantDrafts, setVariantDrafts] = useState<
    Array<{ id: string; sizeCm: number; flavorLabelVi: string; priceVnd: number; isAvailable: boolean }>
  >([]);

  // New product fields
  const [newSku, setNewSku] = useState("");
  const [newCatId, setNewCatId] = useState("");
  const [newNameVi, setNewNameVi] = useState("");
  const [newNameEn, setNewNameEn] = useState("");
  const [newPrice, setNewPrice] = useState(450000);
  const [newShortVi, setNewShortVi] = useState("");
  const [newShortEn, setNewShortEn] = useState("");
  const [newImg, setNewImg] = useState("/images/cakes/vanilla-pearl.jpg");

  const load = async () => {
    setLoading(true);
    const res = await fetch("/api/admin/products", { cache: "no-store" });
    if (res.ok) {
      const data = (await res.json()) as {
        products: AdminProduct[];
        categories: AdminCategory[];
      };
      setProducts(data.products);
      setCategories(data.categories);
      if (data.categories[0] && !newCatId) setNewCatId(data.categories[0].id);
    }
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const startEdit = (p: AdminProduct) => {
    const vi = p.translations.find((t) => t.locale === "vi");
    const en = p.translations.find((t) => t.locale === "en");
    const img = p.images.find((i) => i.isPrimary)?.url ?? p.images[0]?.url ?? "";
    setEditing(p);
    setCreating(false);
    setNameVi(vi?.name ?? "");
    setNameEn(en?.name ?? "");
    setBasePriceVnd(p.basePriceVnd);
    setPrepHours(p.preparationHours);
    setIsAvailable(p.isAvailable);
    setIsFeatured(p.isFeatured);
    setIsSeasonal(p.isSeasonal);
    setIngredientsVi(vi?.ingredients ?? "");
    setPrimaryImageUrl(img);
    setVariantDrafts(p.variants.map((v) => ({ ...v })));
    setFeedback(null);
  };

  const handleUploadImage = async (
    e: React.ChangeEvent<HTMLInputElement>,
    target: "edit" | "create"
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/uploads", { method: "POST", body: fd });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.url) {
      if (target === "edit") setPrimaryImageUrl(data.url);
      else setNewImg(data.url);
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    setFeedback(null);
    const res = await fetch(`/api/admin/products/${editing.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        nameVi,
        nameEn,
        basePriceVnd: Number(basePriceVnd),
        preparationHours: Number(prepHours),
        isAvailable,
        isFeatured,
        isSeasonal,
        ingredientsVi,
        primaryImageUrl,
        variants: variantDrafts.map((v) => ({
          id: v.id,
          priceVnd: Number(v.priceVnd),
          isAvailable: v.isAvailable,
        })),
      }),
    });
    setSaving(false);
    if (res.ok) {
      setFeedback(isVi ? "Đã cập nhật sản phẩm." : "Product updated.");
      await load();
    } else {
      const data = await res.json().catch(() => ({}));
      setFeedback(data.error || "Update failed");
    }
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    const res = await fetch("/api/admin/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sku: newSku,
        categoryId: newCatId,
        basePriceVnd: Number(newPrice),
        preparationHours: 4,
        nameVi: newNameVi,
        nameEn: newNameEn,
        shortDescriptionVi: newShortVi,
        shortDescriptionEn: newShortEn,
        descriptionVi: newShortVi,
        descriptionEn: newShortEn,
        spongeTypeVi: "Genoise Vani Madagascar",
        spongeTypeEn: "Madagascar Vanilla Genoise",
        creamTypeVi: "Kem tươi Chantilly",
        creamTypeEn: "Whipped Chantilly",
        ingredientsVi: "Bơ Normandy, kem tươi, trứng, bột mì Nhật.",
        ingredientsEn: "Normandy butter, whipping cream, eggs, Japanese flour.",
        allergensVi: "Sữa, trứng, gluten.",
        allergensEn: "Dairy, eggs, gluten.",
        storageVi: "Bảo quản lạnh 2°C – 5°C trong 48 giờ.",
        storageEn: "Keep refrigerated at 2°C – 5°C up to 48 hours.",
        imageUrl: newImg,
        variants: [
          {
            sizeCm: 14,
            servingsLabelVi: "4–6 người",
            servingsLabelEn: "4–6 guests",
            flavorCode: "signature",
            flavorLabelVi: "Tiêu chuẩn",
            flavorLabelEn: "Signature",
            priceVnd: Number(newPrice),
          },
        ],
      }),
    });
    setSaving(false);
    if (res.ok) {
      setCreating(false);
      setNewSku("");
      setNewNameVi("");
      setNewNameEn("");
      setNewShortVi("");
      setNewShortEn("");
      setFeedback(isVi ? "Đã tạo mẫu bánh mới." : "New product created.");
      await load();
    } else {
      const data = await res.json().catch(() => ({}));
      setFeedback(data.error || "Creation failed");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-ink">
            {isVi ? "Quản lý danh mục & sản phẩm" : "Product Catalog Management"}
          </h1>
          <p className="mt-1 text-xs text-ink-muted">
            {products.length} {isVi ? "mẫu bánh trong cơ sở dữ liệu" : "products in database"}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => window.location.assign("/api/admin/export?type=products")}
            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-4 py-2 text-xs font-bold text-ink hover:border-primary hover:text-primary"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 text-primary" />
            <span>{isVi ? "Xuất Excel" : "Export Excel"}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setCreating(true);
              setEditing(null);
              setFeedback(null);
            }}
            className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-xs font-bold text-white hover:bg-primary-hover dark:text-[#18151B]"
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={2} />
            <span>{isVi ? "Thêm bánh mới" : "Add Product"}</span>
          </button>
        </div>
      </div>

      {feedback && (
        <div className="bg-secondary-soft px-4 py-2.5 text-xs font-medium text-secondary-strong">
          {feedback}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Product Table */}
        <div className="border border-border bg-surface lg:col-span-7">
          {loading ? (
            <div className="p-8 text-xs text-ink-muted">...</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-border text-ink-muted">
                    <th className="px-4 py-3 font-medium">{isVi ? "Sản phẩm" : "Cake"}</th>
                    <th className="px-4 py-3 text-right font-medium">{isVi ? "Giá gốc" : "Base Price"}</th>
                    <th className="px-4 py-3 text-right font-medium">{isVi ? "Chuẩn bị" : "Lead"}</th>
                    <th className="px-4 py-3 font-medium">{isVi ? "Trạng thái" : "Status"}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {products.map((p) => {
                    const tr =
                      p.translations.find((t) => t.locale === locale) ??
                      p.translations[0];
                    const img = p.images.find((i) => i.isPrimary)?.url ?? p.images[0]?.url;
                    const active = editing?.id === p.id;
                    return (
                      <tr
                        key={p.id}
                        onClick={() => startEdit(p)}
                        className={`cursor-pointer ${
                          active ? "bg-bg-subtle" : "hover:bg-bg-subtle/50"
                        }`}
                      >
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <img
                              src={img}
                              alt=""
                              className="h-11 w-9 shrink-0 object-cover bg-bg-subtle"
                            />
                            <div>
                              <p className="font-medium text-ink">{tr?.name}</p>
                              <p className="text-[11px] text-ink-soft">{p.sku}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-right font-medium tabular-nums">
                          {formatVnd(p.basePriceVnd, locale)}
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums text-ink-muted">
                          {p.preparationHours}h
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`px-2 py-0.5 text-[11px] ${
                              p.isAvailable
                                ? "bg-secondary-soft text-secondary-strong"
                                : "bg-bg-subtle text-ink-soft"
                            }`}
                          >
                            {p.isAvailable
                              ? isVi
                                ? "Đang bán"
                                : "Active"
                              : isVi
                              ? "Tạm ẩn"
                              : "Hidden"}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Editor / Creator Panel */}
        <div className="border border-border bg-surface p-5 lg:col-span-5">
          {creating ? (
            <form onSubmit={handleCreateProduct} className="space-y-4 text-xs">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <h2 className="text-base font-semibold text-ink">
                  {isVi ? "Thêm mẫu bánh mới" : "Create New Product"}
                </h2>
                <button type="button" onClick={() => setCreating(false)}>
                  <X className="h-4 w-4" strokeWidth={1.5} />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input
                  required
                  placeholder="SKU (VD: MDC-016)"
                  value={newSku}
                  onChange={(e) => setNewSku(e.target.value)}
                  className="border border-border bg-bg px-3 py-2"
                />
                <select
                  value={newCatId}
                  onChange={(e) => setNewCatId(e.target.value)}
                  className="border border-border bg-bg px-3 py-2"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.translations.find((t) => t.locale === locale)?.name ?? c.slug}
                    </option>
                  ))}
                </select>
              </div>
              <input
                required
                placeholder="Tên tiếng Việt"
                value={newNameVi}
                onChange={(e) => setNewNameVi(e.target.value)}
                className="w-full border border-border bg-bg px-3 py-2"
              />
              <input
                required
                placeholder="English Name"
                value={newNameEn}
                onChange={(e) => setNewNameEn(e.target.value)}
                className="w-full border border-border bg-bg px-3 py-2"
              />
              <input
                type="number"
                required
                min={50000}
                step={10000}
                value={newPrice}
                onChange={(e) => setNewPrice(Number(e.target.value))}
                className="w-full border border-border bg-bg px-3 py-2 tabular-nums"
              />
              <textarea
                required
                rows={2}
                placeholder="Mô tả ngắn tiếng Việt"
                value={newShortVi}
                onChange={(e) => setNewShortVi(e.target.value)}
                className="w-full border border-border bg-bg px-3 py-2"
              />
              <textarea
                required
                rows={2}
                placeholder="English short description"
                value={newShortEn}
                onChange={(e) => setNewShortEn(e.target.value)}
                className="w-full border border-border bg-bg px-3 py-2"
              />
              <label className="inline-flex cursor-pointer items-center gap-2 border border-border bg-bg px-3 py-2">
                <Upload className="h-3.5 w-3.5" strokeWidth={1.5} />
                <span>{isVi ? "Tải ảnh sản phẩm" : "Upload photo"}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleUploadImage(e, "create")}
                  className="sr-only"
                />
              </label>
              <button
                type="submit"
                disabled={saving}
                className="w-full bg-ink py-2.5 font-medium text-bg hover:bg-accent-strong"
              >
                {isVi ? "Lưu mẫu bánh mới" : "Create Product"}
              </button>
            </form>
          ) : editing ? (
            <form onSubmit={handleSaveEdit} className="space-y-4 text-xs">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <h2 className="text-base font-semibold text-ink">
                  {editing.sku} · {isVi ? "Chỉnh sửa" : "Edit"}
                </h2>
                <button type="button" onClick={() => setEditing(null)}>
                  <X className="h-4 w-4" strokeWidth={1.5} />
                </button>
              </div>

              <div className="flex items-center gap-4">
                <img
                  src={primaryImageUrl}
                  alt=""
                  className="h-20 w-16 border border-border object-cover"
                />
                <label className="inline-flex cursor-pointer items-center gap-2 border border-border bg-bg px-3 py-2">
                  <Upload className="h-3.5 w-3.5" strokeWidth={1.5} />
                  <span>{isVi ? "Đổi ảnh đại diện" : "Replace Photo"}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleUploadImage(e, "edit")}
                    className="sr-only"
                  />
                </label>
              </div>

              <div>
                <label className="text-ink-muted">Tên (VI)</label>
                <input
                  value={nameVi}
                  onChange={(e) => setNameVi(e.target.value)}
                  className="mt-1 w-full border border-border bg-bg px-3 py-2"
                />
              </div>
              <div>
                <label className="text-ink-muted">Name (EN)</label>
                <input
                  value={nameEn}
                  onChange={(e) => setNameEn(e.target.value)}
                  className="mt-1 w-full border border-border bg-bg px-3 py-2"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-ink-muted">
                    {isVi ? "Giá cơ bản (VND)" : "Base Price (VND)"}
                  </label>
                  <input
                    type="number"
                    step={5000}
                    value={basePriceVnd}
                    onChange={(e) => setBasePriceVnd(Number(e.target.value))}
                    className="mt-1 w-full border border-border bg-bg px-3 py-2 tabular-nums"
                  />
                </div>
                <div>
                  <label className="text-ink-muted">
                    {isVi ? "Giờ chuẩn bị" : "Prep Hours"}
                  </label>
                  <input
                    type="number"
                    min={2}
                    max={168}
                    value={prepHours}
                    onChange={(e) => setPrepHours(Number(e.target.value))}
                    className="mt-1 w-full border border-border bg-bg px-3 py-2 tabular-nums"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-4 pt-1">
                <label className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={isAvailable}
                    onChange={(e) => setIsAvailable(e.target.checked)}
                  />
                  <span>{isVi ? "Nhận đơn" : "Available"}</span>
                </label>
                <label className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={isFeatured}
                    onChange={(e) => setIsFeatured(e.target.checked)}
                  />
                  <span>{isVi ? "Nổi bật" : "Featured"}</span>
                </label>
                <label className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={isSeasonal}
                    onChange={(e) => setIsSeasonal(e.target.checked)}
                  />
                  <span>{isVi ? "Theo mùa" : "Seasonal"}</span>
                </label>
              </div>

              <div>
                <label className="text-ink-muted">
                  {isVi ? "Thành phần (VI)" : "Ingredients (VI)"}
                </label>
                <textarea
                  rows={2}
                  value={ingredientsVi}
                  onChange={(e) => setIngredientsVi(e.target.value)}
                  className="mt-1 w-full border border-border bg-bg px-3 py-2"
                />
              </div>

              {/* Variants Price Editor */}
              {variantDrafts.length > 0 && (
                <div className="border-t border-border pt-3">
                  <p className="font-medium text-ink">
                    {isVi ? "Giá theo kích thước / biến thể" : "Variant Prices"}
                  </p>
                  <div className="mt-2 space-y-2">
                    {variantDrafts.map((v, idx) => (
                      <div key={v.id} className="flex items-center gap-2">
                        <span className="w-28 truncate text-ink-muted">
                          {v.sizeCm}cm · {v.flavorLabelVi}
                        </span>
                        <input
                          type="number"
                          step={5000}
                          value={v.priceVnd}
                          onChange={(e) => {
                            const next = [...variantDrafts];
                            next[idx] = { ...v, priceVnd: Number(e.target.value) };
                            setVariantDrafts(next);
                          }}
                          className="flex-1 border border-border bg-bg px-2 py-1 tabular-nums"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={saving}
                data-testid="admin-save-product"
                className="w-full bg-ink py-2.5 font-medium text-bg hover:bg-accent-strong disabled:opacity-50"
              >
                {saving ? "..." : isVi ? "Lưu thay đổi sản phẩm" : "Save Product Changes"}
              </button>
            </form>
          ) : (
            <p className="text-sm text-ink-muted">
              {isVi
                ? "Nhấn vào một mẫu bánh bên trái để chỉnh sửa giá, nguyên liệu, biến thể hoặc ảnh đại diện."
                : "Select any cake on the left to edit pricing, variants, ingredients, or images."}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
