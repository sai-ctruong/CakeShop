import { prisma } from "./prisma";

/**
 * Deterministic merge rule when a guest signs in:
 * - Matching (productId, variantId, customCakeId, normalized inscriptionText, sorted accessories)
 *   combines quantities (capped at 20).
 * - Distinct items & custom cakes are re-attached to the user's cart (and custom cakes claimed by userId).
 * - User cart's existing coupon wins; otherwise guest cart's coupon is preserved.
 * - Guest cart row is deleted cleanly inside one transaction.
 */
export async function mergeGuestCartIntoUserCart(
  userId: string,
  guestToken: string
) {
  return prisma.$transaction(async (tx) => {
    const guestCart = await tx.cart.findUnique({
      where: { guestToken },
      include: { items: true },
    });

    let userCart = await tx.cart.findUnique({
      where: { userId },
      include: { items: true },
    });

    if (!userCart) {
      userCart = await tx.cart.create({
        data: { userId, couponCode: guestCart?.couponCode ?? null },
        include: { items: true },
      });
    }

    if (!guestCart) return userCart;

    const itemSignature = (item: {
      productId: string | null;
      variantId: string | null;
      customCakeId: string | null;
      inscriptionText: string | null;
      accessories: unknown;
    }) => {
      const acc = Array.isArray(item.accessories)
        ? [...item.accessories].map(String).sort().join(",")
        : "";
      return [
        item.productId ?? "",
        item.variantId ?? "",
        item.customCakeId ?? "",
        (item.inscriptionText ?? "").trim().toLowerCase(),
        acc,
      ].join("|");
    };

    const existingBySig = new Map(
      userCart.items.map((item) => [itemSignature(item), item])
    );

    for (const gItem of guestCart.items) {
      if (gItem.customCakeId) {
        await tx.customCake.updateMany({
          where: { id: gItem.customCakeId, userId: null },
          data: { userId },
        });
      }

      const sig = itemSignature(gItem);
      const match = existingBySig.get(sig);
      if (match) {
        await tx.cartItem.update({
          where: { id: match.id },
          data: { quantity: Math.min(20, match.quantity + gItem.quantity) },
        });
      } else {
        await tx.cartItem.create({
          data: {
            cartId: userCart.id,
            productId: gItem.productId,
            variantId: gItem.variantId,
            customCakeId: gItem.customCakeId,
            quantity: gItem.quantity,
            inscriptionText: gItem.inscriptionText,
            accessories: gItem.accessories as object,
            itemNotes: gItem.itemNotes,
          },
        });
      }
    }

    if (!userCart.couponCode && guestCart.couponCode) {
      await tx.cart.update({
        where: { id: userCart.id },
        data: { couponCode: guestCart.couponCode },
      });
    }

    await tx.cart.delete({ where: { id: guestCart.id } });
    return tx.cart.findUniqueOrThrow({ where: { id: userCart.id } });
  });
}
