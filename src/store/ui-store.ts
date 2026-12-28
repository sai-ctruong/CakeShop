"use client";

import { create } from "zustand";

export interface CartItemView {
  id: string;
  quantity: number;
  inscriptionText: string | null;
  accessories: string[];
  accessoryDetails: Array<{
    code: string;
    labelVi: string;
    labelEn: string;
    priceVnd: number;
  }>;
  itemNotes: string | null;
  unitPriceVnd: number;
  accessoriesPriceVnd: number;
  lineTotalVnd: number;
  preparationHours: number;
  isMultiTier: boolean;
  type: "PRODUCT" | "CUSTOM_CAKE";
  productId: string | null;
  variantId: string | null;
  customCakeId: string | null;
  slug: string | null;
  titleVi: string;
  titleEn: string;
  subtitleVi: string;
  subtitleEn: string;
  imageUrl: string;
  categoryId: string | null;
  availableVariants: Array<{
    id: string;
    sizeCm: number;
    flavorLabelVi: string;
    flavorLabelEn: string;
    priceVnd: number;
  }>;
}

export interface CartStateData {
  cartId: string | null;
  items: CartItemView[];
  couponCode: string | null;
  couponDescriptionVi: string | null;
  couponDescriptionEn: string | null;
  couponError?: string;
  subtotalVnd: number;
  accessoriesFeeVnd: number;
  discountVnd: number;
  estimatedTotalVnd: number;
  totalQuantity: number;
  maxPreparationHours: number;
  hasMultiTier: boolean;
}

export interface FlyParticle {
  id: number;
  imageUrl: string;
  fromX: number;
  fromY: number;
}

export interface RecentlyViewedCake {
  slug: string;
  nameVi: string;
  nameEn: string;
  priceVnd: number;
  imageUrl: string;
}

interface UiStore {
  cart: CartStateData;
  cartLoading: boolean;
  cartDrawerOpen: boolean;
  lastAddedItemTitle: string | null;
  searchOpen: boolean;
  mobileMenuOpen: boolean;
  quickViewSlug: string | null;
  flyParticles: FlyParticle[];
  wishlistIds: string[];
  recentlyViewed: RecentlyViewedCake[];
  toastMessage: string | null;

  setCartDrawerOpen: (open: boolean) => void;
  setSearchOpen: (open: boolean) => void;
  setMobileMenuOpen: (open: boolean) => void;
  setQuickViewSlug: (slug: string | null) => void;
  showToast: (msg: string) => void;
  triggerFlyToCart: (imageUrl: string, fromX: number, fromY: number) => void;
  removeFlyParticle: (id: number) => void;

  fetchCart: () => Promise<void>;
  addToCart: (payload: {
    productId?: string;
    variantId?: string;
    customCakeId?: string;
    quantity?: number;
    inscriptionText?: string;
    accessories?: string[];
    itemNotes?: string;
    flyImageUrl?: string;
    flyOrigin?: { x: number; y: number };
    displayTitle?: string;
    openDrawer?: boolean;
  }) => Promise<boolean>;
  updateCartItem: (
    id: string,
    payload: {
      quantity?: number;
      variantId?: string;
      inscriptionText?: string | null;
      accessories?: string[];
    }
  ) => Promise<void>;
  removeCartItem: (id: string) => Promise<void>;
  applyCoupon: (code: string | null) => Promise<{ ok: boolean; error?: string }>;

  fetchWishlist: () => Promise<void>;
  toggleWishlist: (productId: string) => Promise<{ ok: boolean; favorited?: boolean; needsAuth?: boolean }>;
  recordRecentlyViewed: (item: RecentlyViewedCake) => void;
  hydrateRecentlyViewed: () => void;
}

const EMPTY_CART: CartStateData = {
  cartId: null,
  items: [],
  couponCode: null,
  couponDescriptionVi: null,
  couponDescriptionEn: null,
  subtotalVnd: 0,
  accessoriesFeeVnd: 0,
  discountVnd: 0,
  estimatedTotalVnd: 0,
  totalQuantity: 0,
  maxPreparationHours: 4,
  hasMultiTier: false,
};

const RECENT_KEY = "maison_recently_viewed_v1";

export const useUiStore = create<UiStore>((set, get) => ({
  cart: EMPTY_CART,
  cartLoading: false,
  cartDrawerOpen: false,
  lastAddedItemTitle: null,
  searchOpen: false,
  mobileMenuOpen: false,
  quickViewSlug: null,
  flyParticles: [],
  wishlistIds: [],
  recentlyViewed: [],
  toastMessage: null,

  setCartDrawerOpen: (open) => set({ cartDrawerOpen: open }),
  setSearchOpen: (open) => set({ searchOpen: open }),
  setMobileMenuOpen: (open) => set({ mobileMenuOpen: open }),
  setQuickViewSlug: (slug) => set({ quickViewSlug: slug }),

  showToast: (msg) => {
    set({ toastMessage: msg });
    setTimeout(() => {
      if (get().toastMessage === msg) set({ toastMessage: null });
    }, 3400);
  },

  triggerFlyToCart: (imageUrl, fromX, fromY) => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    set((state) => ({
      flyParticles: [...state.flyParticles, { id, imageUrl, fromX, fromY }],
    }));
  },

  removeFlyParticle: (id) =>
    set((state) => ({
      flyParticles: state.flyParticles.filter((p) => p.id !== id),
    })),

  fetchCart: async () => {
    set({ cartLoading: true });
    try {
      const res = await fetch("/api/cart", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as CartStateData;
        set({ cart: data });
      }
    } finally {
      set({ cartLoading: false });
    }
  },

  addToCart: async (payload) => {
    if (payload.flyImageUrl && payload.flyOrigin) {
      get().triggerFlyToCart(
        payload.flyImageUrl,
        payload.flyOrigin.x,
        payload.flyOrigin.y
      );
    }
    const res = await fetch("/api/cart", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        productId: payload.productId,
        variantId: payload.variantId,
        customCakeId: payload.customCakeId,
        quantity: payload.quantity ?? 1,
        inscriptionText: payload.inscriptionText,
        accessories: payload.accessories ?? [],
        itemNotes: payload.itemNotes,
      }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      get().showToast(err.error || "Unable to add to bag");
      return false;
    }
    const data = (await res.json()) as CartStateData;
    set({
      cart: data,
      lastAddedItemTitle: payload.displayTitle ?? null,
    });
    if (payload.openDrawer !== false) {
      setTimeout(() => {
        set({ cartDrawerOpen: true });
      }, payload.flyImageUrl ? 340 : 0);
    }
    return true;
  },

  updateCartItem: async (id, payload) => {
    const res = await fetch(`/api/cart/items/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      const data = (await res.json()) as CartStateData;
      set({ cart: data });
    }
  },

  removeCartItem: async (id) => {
    const res = await fetch(`/api/cart/items/${id}`, { method: "DELETE" });
    if (res.ok) {
      const data = (await res.json()) as CartStateData;
      set({ cart: data });
    }
  },

  applyCoupon: async (code) => {
    const res = await fetch("/api/cart", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ couponCode: code }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { ok: false, error: data.error || "Invalid voucher code" };
    }
    set({ cart: data as CartStateData });
    return { ok: true };
  },

  fetchWishlist: async () => {
    const res = await fetch("/api/wishlist", { cache: "no-store" });
    if (res.ok) {
      const data = (await res.json()) as { productIds?: string[] };
      set({ wishlistIds: data.productIds ?? [] });
    }
  },

  toggleWishlist: async (productId) => {
    const res = await fetch("/api/wishlist", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ productId }),
    });
    if (res.status === 401) {
      return { ok: false, needsAuth: true };
    }
    if (!res.ok) return { ok: false };
    const data = (await res.json()) as { favorited: boolean };
    set((state) => ({
      wishlistIds: data.favorited
        ? Array.from(new Set([...state.wishlistIds, productId]))
        : state.wishlistIds.filter((id) => id !== productId),
    }));
    return { ok: true, favorited: data.favorited };
  },

  recordRecentlyViewed: (item) => {
    set((state) => {
      const next = [
        item,
        ...state.recentlyViewed.filter((r) => r.slug !== item.slug),
      ].slice(0, 6);
      if (typeof window !== "undefined") {
        try {
          window.localStorage.setItem(RECENT_KEY, JSON.stringify(next));
        } catch {
          // ignore storage quota errors
        }
      }
      return { recentlyViewed: next };
    });
  },

  hydrateRecentlyViewed: () => {
    if (typeof window === "undefined") return;
    try {
      const raw = window.localStorage.getItem(RECENT_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as RecentlyViewedCake[];
        if (Array.isArray(parsed)) set({ recentlyViewed: parsed.slice(0, 6) });
      }
    } catch {
      // ignore invalid storage
    }
  },
}));
