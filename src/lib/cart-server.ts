import crypto from "crypto";
import { cookies } from "next/headers";
import { prisma } from "./prisma";
import { calculateAccessoriesFeeVnd, calculateOrderTotals } from "./pricing";
import { ACCESSORY_OPTIONS } from "./constants";
import { mergeGuestCartIntoUserCart } from "./cart-merge";
export { mergeGuestCartIntoUserCart } from "./cart-merge";

export const GUEST_CART_COOKIE = "maison_cart_token";

export async function getOrCreateGuestToken(): Promise<string> {
  const store = await cookies();
  const existing = store.get(GUEST_CART_COOKIE)?.value;
  if (existing && existing.length >= 16) return existing;
  return crypto.randomBytes(24).toString("hex");
}

export async function readGuestToken(): Promise<string | null> {
  const store = await cookies();
  return store.get(GUEST_CART_COOKIE)?.value ?? null;
}

export async function resolveCart(userId?: string | null, guestToken?: string | null) {
  if (userId) {
    let userCart = await prisma.cart.findUnique({ where: { userId } });
    if (guestToken) {
      const guestCart = await prisma.cart.findUnique({
        where: { guestToken },
        include: { items: true },
      });
      if (guestCart && guestCart.id !== userCart?.id) {
        userCart = await mergeGuestCartIntoUserCart(userId, guestToken);
      }
    }
    if (!userCart) {
      userCart = await prisma.cart.create({ data: { userId } });
    }
    return userCart;
  }

  if (guestToken) {
    const existing = await prisma.cart.findUnique({ where: { guestToken } });
    if (existing) return existing;
    return prisma.cart.create({ data: { guestToken } });
  }

  return null;
}

export interface HydratedCartItem {
  id: string;
  quantity: number;
  inscriptionText: string | null;
  accessories: string[];
  accessoryDetails: Array<{ code: string; labelVi: string; labelEn: string; priceVnd: number }>;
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

export async function getHydratedCart(params: {
  userId?: string | null;
  guestToken?: string | null;
  customerEmail?: string | null;
}) {
  const cart = await resolveCart(params.userId, params.guestToken);
  if (!cart) {
    return {
      cartId: null,
      items: [] as HydratedCartItem[],
      couponCode: null as string | null,
      couponDescriptionVi: null as string | null,
      couponDescriptionEn: null as string | null,
      couponError: undefined as string | undefined,
      subtotalVnd: 0,
      accessoriesFeeVnd: 0,
      discountVnd: 0,
      estimatedTotalVnd: 0,
      totalQuantity: 0,
      maxPreparationHours: 4,
      hasMultiTier: false,
    };
  }

  const rawItems = await prisma.cartItem.findMany({
    where: { cartId: cart.id },
    orderBy: { createdAt: "asc" },
    include: {
      product: {
        include: {
          translations: true,
          images: { orderBy: { sortOrder: "asc" } },
          variants: { where: { isAvailable: true }, orderBy: { sortOrder: "asc" } },
        },
      },
      variant: true,
      customCake: true,
    },
  });

  const hydrated: HydratedCartItem[] = [];

  for (const item of rawItems) {
    const accessoryCodes = Array.isArray(item.accessories)
      ? item.accessories.map(String)
      : [];
    const accessoryDetails = accessoryCodes
      .map((code) => ACCESSORY_OPTIONS.find((a) => a.code === code))
      .filter((a): a is (typeof ACCESSORY_OPTIONS)[number] => Boolean(a))
      .map((a) => ({
        code: a.code,
        labelVi: a.labelVi,
        labelEn: a.labelEn,
        priceVnd: a.priceVnd,
      }));
    const accessoriesPriceVnd = calculateAccessoriesFeeVnd(accessoryCodes);

    if (item.customCake) {
      const cc = item.customCake;
      const unitPriceVnd = cc.quotedPriceVnd ?? cc.estimatedPriceVnd;
      const lineTotalVnd = (unitPriceVnd + accessoriesPriceVnd) * item.quantity;
      hydrated.push({
        id: item.id,
        quantity: item.quantity,
        inscriptionText: item.inscriptionText ?? cc.inscriptionText ?? null,
        accessories: accessoryCodes,
        accessoryDetails,
        itemNotes: item.itemNotes ?? cc.notes ?? null,
        unitPriceVnd,
        accessoriesPriceVnd,
        lineTotalVnd,
        preparationHours: cc.tiers >= 3 ? 48 : cc.tiers === 2 ? 24 : 8,
        isMultiTier: cc.tiers >= 2,
        type: "CUSTOM_CAKE",
        productId: null,
        variantId: null,
        customCakeId: cc.id,
        slug: null,
        titleVi: cc.title || "Bánh Thiết Kế Riêng",
        titleEn: cc.title || "Bespoke Studio Cake",
        subtitleVi: `${cc.diameterCm}cm · ${cc.tiers} tầng · ${cc.shape}`,
        subtitleEn: `${cc.diameterCm}cm · ${cc.tiers} tier(s) · ${cc.shape}`,
        imageUrl: cc.referenceImageUrl || "/images/brand/studio-craft.jpg",
        categoryId: null,
        availableVariants: [],
      });
    } else if (item.product) {
      const viTr = item.product.translations.find((t) => t.locale === "vi");
      const enTr = item.product.translations.find((t) => t.locale === "en");
      const variant = item.variant ?? item.product.variants[0] ?? null;
      const unitPriceVnd = variant?.priceVnd ?? item.product.basePriceVnd;
      const lineTotalVnd = (unitPriceVnd + accessoriesPriceVnd) * item.quantity;
      const primaryImg =
        item.product.images.find((i) => i.isPrimary)?.url ??
        item.product.images[0]?.url ??
        "/images/cakes/strawberry-symphony.jpg";

      hydrated.push({
        id: item.id,
        quantity: item.quantity,
        inscriptionText: item.inscriptionText,
        accessories: accessoryCodes,
        accessoryDetails,
        itemNotes: item.itemNotes,
        unitPriceVnd,
        accessoriesPriceVnd,
        lineTotalVnd,
        preparationHours: item.product.preparationHours,
        isMultiTier: item.product.isMultiTier,
        type: "PRODUCT",
        productId: item.product.id,
        variantId: variant?.id ?? null,
        customCakeId: null,
        slug: item.product.slug,
        titleVi: viTr?.name ?? item.product.slug,
        titleEn: enTr?.name ?? item.product.slug,
        subtitleVi: variant
          ? `${variant.sizeCm}cm · ${variant.flavorLabelVi}`
          : "Tiêu chuẩn",
        subtitleEn: variant
          ? `${variant.sizeCm}cm · ${variant.flavorLabelEn}`
          : "Standard",
        imageUrl: primaryImg,
        categoryId: item.product.categoryId,
        availableVariants: item.product.variants.map((v) => ({
          id: v.id,
          sizeCm: v.sizeCm,
          flavorLabelVi: v.flavorLabelVi,
          flavorLabelEn: v.flavorLabelEn,
          priceVnd: v.priceVnd,
        })),
      });
    }
  }

  // Evaluate coupon if applied
  let couponInput = null;
  let couponDescriptionVi: string | null = null;
  let couponDescriptionEn: string | null = null;

  if (cart.couponCode) {
    const coupon = await prisma.coupon.findUnique({
      where: { code: cart.couponCode.toUpperCase() },
    });
    if (coupon) {
      couponDescriptionVi = coupon.descriptionVi;
      couponDescriptionEn = coupon.descriptionEn;
      const userRedemptionCount =
        params.userId || params.customerEmail
          ? await prisma.couponRedemption.count({
              where: {
                couponId: coupon.id,
                OR: [
                  ...(params.userId ? [{ userId: params.userId }] : []),
                  ...(params.customerEmail
                    ? [{ customerEmail: params.customerEmail.toLowerCase() }]
                    : []),
                ],
              },
            })
          : 0;

      couponInput = {
        ...coupon,
        userRedemptionCount,
      };
    }
  }

  const pricing = calculateOrderTotals({
    items: hydrated.map((h) => ({
      productId: h.productId,
      categoryId: h.categoryId,
      unitPriceVnd: h.unitPriceVnd,
      quantity: h.quantity,
      accessoryCodes: h.accessories,
      isMultiTier: h.isMultiTier,
    })),
    deliveryMethod: "PICKUP",
    isRushOrder: false,
    rushOrderSurchargeVnd: 0,
    coupon: couponInput,
  });

  return {
    cartId: cart.id,
    items: hydrated,
    couponCode: cart.couponCode,
    couponDescriptionVi,
    couponDescriptionEn,
    couponError: pricing.couponError,
    subtotalVnd: pricing.subtotalVnd,
    accessoriesFeeVnd: pricing.accessoriesFeeVnd,
    discountVnd: pricing.discountVnd,
    estimatedTotalVnd: pricing.totalVnd,
    totalQuantity: hydrated.reduce((acc, i) => acc + i.quantity, 0),
    maxPreparationHours: hydrated.reduce(
      (max, i) => Math.max(max, i.preparationHours),
      4
    ),
    hasMultiTier: hydrated.some((i) => i.isMultiTier),
  };
}
