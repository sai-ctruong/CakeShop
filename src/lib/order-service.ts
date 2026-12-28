import {
  DeliveryMethod,
  EmailTemplateType,
  Locale,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  Prisma,
} from "@prisma/client";
import { prisma } from "./prisma";
import { ACCESSORY_OPTIONS, ORDER_TRANSITIONS } from "./constants";
import { calculateAccessoriesFeeVnd, calculateOrderTotals } from "./pricing";
import { generateOrderNumber, generateTrackingCode } from "./format";
import { renderOrderLifecycleEmail, type OrderEmailData } from "./email-templates";
import { queueAndDispatchEmail } from "./email-outbox";
import { recordAuditLog } from "./audit";
import {
  awardOrderPointsIfEligible,
  getOrCreateLoyaltyAccount,
  redeemPointsInTx,
  refundRedeemedPointsInTx,
} from "./loyalty";

export interface CreateOrderInput {
  idempotencyKey?: string | null;
  userId?: string | null;
  guestToken?: string | null;
  locale: Locale;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  recipientName?: string | null;
  recipientPhone?: string | null;
  deliveryMethod: DeliveryMethod;
  deliveryZoneId?: string | null;
  deliveryAddress?: string | null;
  deliveryDistrict?: string | null;
  deliveryDate: string; // YYYY-MM-DD
  deliverySlotId: string;
  deliveryNotes?: string | null;
  allergyNotes?: string | null;
  paymentMethod: PaymentMethod;
  couponCode?: string | null;
  pointsToRedeem?: number | null;
}

export class OrderDomainError extends Error {
  constructor(
    public code: string,
    public messageVi: string,
    public messageEn: string,
    public statusCode = 400
  ) {
    super(messageEn);
  }
}

export function buildOrderEmailData(order: {
  orderNumber: string;
  trackingCode: string;
  locale: Locale;
  customerName: string;
  recipientName: string;
  recipientPhone: string;
  deliveryMethod: DeliveryMethod;
  deliveryAddress: string | null;
  deliveryDate: string;
  deliverySlotLabel: string;
  subtotalVnd: number;
  accessoriesFeeVnd: number;
  discountVnd: number;
  pointsDiscountVnd?: number;
  shippingFeeVnd: number;
  rushFeeVnd: number;
  totalVnd: number;
  paidAmountVnd: number;
  cancellationReason: string | null;
  items: Array<{
    titleSnapshotVi: string;
    titleSnapshotEn: string;
    quantity: number;
    unitPriceVnd: number;
    totalPriceVnd: number;
    inscriptionText: string | null;
    configurationSnapshot: unknown;
  }>;
}): OrderEmailData {
  return {
    orderNumber: order.orderNumber,
    trackingCode: order.trackingCode,
    locale: order.locale,
    customerName: order.customerName,
    recipientName: order.recipientName,
    recipientPhone: order.recipientPhone,
    deliveryMethod: order.deliveryMethod,
    deliveryAddress: order.deliveryAddress,
    deliveryDate: order.deliveryDate,
    deliverySlotLabel: order.deliverySlotLabel,
    subtotalVnd: order.subtotalVnd,
    accessoriesFeeVnd: order.accessoriesFeeVnd,
    discountVnd: order.discountVnd,
    pointsDiscountVnd: order.pointsDiscountVnd ?? 0,
    shippingFeeVnd: order.shippingFeeVnd,
    rushFeeVnd: order.rushFeeVnd,
    totalVnd: order.totalVnd,
    paidAmountVnd: order.paidAmountVnd,
    cancellationReason: order.cancellationReason,
    items: order.items.map((it) => {
      const cfg = (it.configurationSnapshot ?? {}) as Record<string, unknown>;
      const summaryText =
        typeof cfg.summary === "string"
          ? cfg.summary
          : cfg.sizeCm
          ? `${cfg.sizeCm}cm`
          : undefined;
      return {
        titleVi: it.titleSnapshotVi,
        titleEn: it.titleSnapshotEn,
        quantity: it.quantity,
        unitPriceVnd: it.unitPriceVnd,
        totalPriceVnd: it.totalPriceVnd,
        inscriptionText: it.inscriptionText,
        summaryText,
      };
    }),
  };
}

/**
 * Authoritative transactional order creation:
 * 1. Idempotency check prevents double-click duplicate orders.
 * 2. Loads real items from Cart in DB (never trusts client prices/totals).
 * 3. Validates delivery zone, coupon, and Maison Rewards points strictly server-side.
 * 4. Atomically deducts redeemed points & increments coupon usage inside transaction.
 * 5. Creates immutable Order + OrderItems snapshot + initial Payment + OrderStatusHistory.
 * 6. Clears Cart & dispatches non-blocking ORDER_RECEIVED email AFTER commit.
 */
export async function createOrderFromCart(input: CreateOrderInput) {
  if (input.idempotencyKey) {
    const existing = await prisma.order.findUnique({
      where: { idempotencyKey: input.idempotencyKey },
      include: { items: true, payments: true },
    });
    if (existing) {
      return { order: existing, deduplicated: true };
    }
  }

  const normalizedEmail = input.customerEmail.toLowerCase().trim();
  const recipientName = (input.recipientName?.trim() || input.customerName.trim());
  const recipientPhone = (input.recipientPhone?.trim() || input.customerPhone.trim());

  const createdOrder = await prisma.$transaction(
    async (tx) => {
      const cart = input.userId
        ? await tx.cart.findUnique({ where: { userId: input.userId } })
        : input.guestToken
        ? await tx.cart.findUnique({ where: { guestToken: input.guestToken } })
        : null;

      if (!cart) {
        throw new OrderDomainError(
          "CART_EMPTY",
          "Giỏ hàng của bạn đang trống.",
          "Your shopping bag is empty."
        );
      }

      const cartItems = await tx.cartItem.findMany({
        where: { cartId: cart.id },
        include: {
          product: {
            include: {
              translations: true,
              images: { orderBy: { sortOrder: "asc" } },
              variants: true,
            },
          },
          variant: true,
          customCake: true,
        },
      });

      if (cartItems.length === 0) {
        throw new OrderDomainError(
          "CART_EMPTY",
          "Giỏ hàng của bạn đang trống.",
          "Your shopping bag is empty."
        );
      }

      const settings =
        (await tx.storeSettings.findUnique({ where: { id: "default" } })) ??
        (await tx.storeSettings.create({ data: { id: "default" } }));

      const slot = await tx.deliverySlot.findUnique({
        where: { id: input.deliverySlotId },
      });
      if (!slot || !slot.isActive) {
        throw new OrderDomainError(
          "INVALID_SLOT",
          "Khung giờ nhận bánh không hợp lệ.",
          "Selected delivery slot is invalid."
        );
      }

      let zone = null;
      if (input.deliveryMethod === DeliveryMethod.DELIVERY) {
        if (input.deliveryZoneId) {
          zone = await tx.deliveryZone.findUnique({
            where: { id: input.deliveryZoneId },
          });
        } else {
          zone = await tx.deliveryZone.findFirst({
            where: { isSupported: true },
            orderBy: { sortOrder: "asc" },
          });
        }

        if (!zone || !zone.isSupported) {
          throw new OrderDomainError(
            "ZONE_UNSUPPORTED",
            "Khu vực bạn chọn hiện chưa hỗ trợ giao bánh kem. Vui lòng chọn nhận tại cửa hàng.",
            "The selected area is outside our delivery zone. Please select Store Pickup."
          );
        }
        if (!input.deliveryAddress || input.deliveryAddress.trim().length < 6) {
          throw new OrderDomainError(
            "ADDRESS_REQUIRED",
            "Vui lòng nhập địa chỉ giao hàng chi tiết.",
            "Please enter a complete street delivery address."
          );
        }
      }

      // Build authoritative line snapshots from DB
      const pricedLines: Array<{
        productId: string | null;
        categoryId: string | null;
        variantId: string | null;
        customCakeId: string | null;
        titleSnapshotVi: string;
        titleSnapshotEn: string;
        skuSnapshot: string | null;
        imageUrlSnapshot: string | null;
        quantity: number;
        unitPriceVnd: number;
        accessoriesPriceVnd: number;
        totalPriceVnd: number;
        inscriptionText: string | null;
        accessoryCodes: string[];
        accessoriesSnapshot: object;
        configurationSnapshot: object;
        isMultiTier: boolean;
      }> = [];

      for (const ci of cartItems) {
        const qty = Math.max(1, Math.min(20, ci.quantity));
        const accessoryCodes = Array.isArray(ci.accessories)
          ? ci.accessories.map(String)
          : [];
        const accessoriesSnapshot = accessoryCodes
          .map((code) => ACCESSORY_OPTIONS.find((a) => a.code === code))
          .filter(Boolean);
        const accessoriesPriceVnd = calculateAccessoriesFeeVnd(accessoryCodes);

        if (ci.customCake) {
          const cc = ci.customCake;
          const unitPriceVnd = cc.quotedPriceVnd ?? cc.estimatedPriceVnd;

          pricedLines.push({
            productId: null,
            categoryId: null,
            variantId: null,
            customCakeId: cc.id,
            titleSnapshotVi: cc.title || "Bánh Thiết Kế Riêng",
            titleSnapshotEn: cc.title || "Custom Studio Cake",
            skuSnapshot: `STUDIO-${cc.id.slice(-6).toUpperCase()}`,
            imageUrlSnapshot: cc.referenceImageUrl || "/images/brand/studio-craft.jpg",
            quantity: qty,
            unitPriceVnd,
            accessoriesPriceVnd,
            totalPriceVnd: (unitPriceVnd + accessoriesPriceVnd) * qty,
            inscriptionText: ci.inscriptionText ?? cc.inscriptionText ?? null,
            accessoryCodes,
            accessoriesSnapshot,
            configurationSnapshot: {
              type: "CUSTOM_CAKE",
              shape: cc.shape,
              diameterCm: cc.diameterCm,
              tiers: cc.tiers,
              spongeFlavor: cc.spongeFlavor,
              fillingFlavor: cc.fillingFlavor,
              creamType: cc.creamType,
              creamColorHex: cc.creamColorHex,
              borderStyle: cc.borderStyle,
              decorationStyle: cc.decorationStyle,
              toppings: cc.toppings,
              fruits: cc.fruits,
              flowers: cc.flowers,
              candles: cc.candles,
              inscriptionColorHex: cc.inscriptionColorHex,
              referenceImageUrl: cc.referenceImageUrl,
              notes: cc.notes,
              summary: `${cc.diameterCm}cm · ${cc.shape}`,
            },
            isMultiTier: cc.tiers >= 2,
          });
        } else if (ci.product) {
          if (!ci.product.isAvailable) {
            throw new OrderDomainError(
              "PRODUCT_UNAVAILABLE",
              "Một sản phẩm trong giỏ hiện tạm ngừng nhận đơn.",
              "An item in your bag is temporarily unavailable."
            );
          }
          const variant =
            ci.variant ??
            ci.product.variants.find((v) => v.isAvailable) ??
            null;
          if (variant && !variant.isAvailable) {
            throw new OrderDomainError(
              "VARIANT_UNAVAILABLE",
              "Kích thước bánh bạn chọn hiện tạm hết hàng.",
              "The selected cake size is currently unavailable."
            );
          }
          const unitPriceVnd = variant?.priceVnd ?? ci.product.basePriceVnd;
          const viTr = ci.product.translations.find((t) => t.locale === "vi");
          const enTr = ci.product.translations.find((t) => t.locale === "en");
          const img =
            ci.product.images.find((i) => i.isPrimary)?.url ??
            ci.product.images[0]?.url ??
            null;

          pricedLines.push({
            productId: ci.product.id,
            categoryId: ci.product.categoryId,
            variantId: variant?.id ?? null,
            customCakeId: null,
            titleSnapshotVi: viTr?.name ?? ci.product.slug,
            titleSnapshotEn: enTr?.name ?? ci.product.slug,
            skuSnapshot: variant?.sku ?? ci.product.sku,
            imageUrlSnapshot: img,
            quantity: qty,
            unitPriceVnd,
            accessoriesPriceVnd,
            totalPriceVnd: (unitPriceVnd + accessoriesPriceVnd) * qty,
            inscriptionText: ci.inscriptionText,
            accessoryCodes,
            accessoriesSnapshot,
            configurationSnapshot: {
              type: "CATALOG_PRODUCT",
              sizeCm: variant?.sizeCm ?? null,
              servingsVi: variant?.servingsLabelVi ?? null,
              servingsEn: variant?.servingsLabelEn ?? null,
              flavorVi: variant?.flavorLabelVi ?? null,
              flavorEn: variant?.flavorLabelEn ?? null,
              summary: variant ? `${variant.sizeCm}cm` : "Tiêu chuẩn",
            },
            isMultiTier: ci.product.isMultiTier,
          });
        }
      }

      // Evaluate & lock coupon if present
      const activeCouponCode = (input.couponCode ?? cart.couponCode ?? "")
        .trim()
        .toUpperCase();
      let couponRecord = null;
      let couponInput = null;

      if (activeCouponCode) {
        couponRecord = await tx.coupon.findUnique({
          where: { code: activeCouponCode },
        });
        if (!couponRecord) {
          throw new OrderDomainError(
            "COUPON_INVALID",
            "Mã giảm giá không tồn tại.",
            "Voucher code is invalid."
          );
        }
        const userRedemptionCount = await tx.couponRedemption.count({
          where: {
            couponId: couponRecord.id,
            OR: [
              ...(input.userId ? [{ userId: input.userId }] : []),
              { customerEmail: normalizedEmail },
            ],
          },
        });
        couponInput = {
          ...couponRecord,
          userRedemptionCount,
        };
      }

      // Evaluate Maison Rewards loyalty points if user requested redemption
      const requestedPoints = Math.max(0, Math.floor(input.pointsToRedeem ?? 0));
      let availableLoyaltyPoints = 0;

      if (requestedPoints > 0) {
        if (!input.userId) {
          throw new OrderDomainError(
            "LOYALTY_LOGIN_REQUIRED",
            "Vui lòng đăng nhập để sử dụng điểm thành viên Maison Rewards.",
            "Please sign in to redeem Maison Rewards points.",
            401
          );
        }
        const loyaltyAcc = await getOrCreateLoyaltyAccount(input.userId, tx);
        availableLoyaltyPoints = loyaltyAcc.pointsBalance;
      }

      // Authoritative total computation
      const pricing = calculateOrderTotals({
        items: pricedLines.map((l) => ({
          productId: l.productId,
          categoryId: l.categoryId,
          unitPriceVnd: l.unitPriceVnd,
          quantity: l.quantity,
          accessoryCodes: l.accessoryCodes,
          isMultiTier: l.isMultiTier,
        })),
        deliveryMethod: input.deliveryMethod,
        deliveryZone: zone,
        isRushOrder: false,
        rushOrderSurchargeVnd: 0,
        coupon: couponInput,
        availableLoyaltyPoints,
        requestedLoyaltyPoints: requestedPoints,
        depositThresholdVnd: settings.depositThresholdVnd,
        depositPercentage: settings.depositPercentage,
      });

      if (couponRecord && pricing.couponError) {
        throw new OrderDomainError(
          `COUPON_${pricing.couponError}`,
          "Mã giảm giá không còn hợp lệ cho đơn hàng này.",
          `Voucher cannot be applied (${pricing.couponError}).`
        );
      }

      if (requestedPoints > 0 && pricing.loyaltyError === "INSUFFICIENT_POINTS") {
        throw new OrderDomainError(
          "INSUFFICIENT_LOYALTY_POINTS",
          "Số điểm bạn yêu cầu vượt quá số dư điểm hiện có.",
          "Requested loyalty points exceed your available balance.",
          400
        );
      }

      const orderNumber = generateOrderNumber(input.deliveryDate);
      const trackingCode = generateTrackingCode();
      const slotLabel = input.locale === "vi" ? slot.labelVi : slot.labelEn;

      const order = await tx.order.create({
        data: {
          orderNumber,
          trackingCode,
          idempotencyKey: input.idempotencyKey || null,
          userId: input.userId ?? null,
          locale: input.locale,
          status: OrderStatus.PENDING_CONFIRMATION,
          paymentStatus:
            input.paymentMethod === PaymentMethod.COD
              ? PaymentStatus.UNPAID
              : PaymentStatus.PENDING,
          paymentMethod: input.paymentMethod,
          deliveryMethod: input.deliveryMethod,
          customerName: input.customerName.trim(),
          customerEmail: normalizedEmail,
          customerPhone: input.customerPhone.trim(),
          recipientName,
          recipientPhone,
          deliveryAddress:
            input.deliveryMethod === DeliveryMethod.DELIVERY
              ? input.deliveryAddress?.trim() || null
              : settings.addressVi,
          deliveryDistrict: input.deliveryDistrict?.trim() || zone?.nameVi || null,
          deliveryZoneId: zone?.id ?? null,
          deliveryDate: input.deliveryDate,
          deliverySlotId: slot.id,
          deliverySlotLabel: slotLabel,
          deliveryNotes: input.deliveryNotes?.trim() || null,
          allergyNotes: input.allergyNotes?.trim() || null,
          subtotalVnd: pricing.subtotalVnd,
          accessoriesFeeVnd: pricing.accessoriesFeeVnd,
          discountVnd: pricing.discountVnd,
          pointsRedeemed: pricing.pointsRedeemed,
          pointsDiscountVnd: pricing.pointsDiscountVnd,
          pointsEarned: 0,
          shippingFeeVnd: pricing.shippingFeeVnd,
          rushFeeVnd: 0,
          totalVnd: pricing.totalVnd,
          depositRequiredVnd: pricing.depositRequiredVnd,
          paidAmountVnd: 0,
          couponId: couponRecord && pricing.discountVnd > 0 ? couponRecord.id : null,
          couponCodeSnapshot:
            couponRecord && pricing.discountVnd > 0 ? couponRecord.code : null,
          customerSnapshot: {
            customerName: input.customerName.trim(),
            customerEmail: normalizedEmail,
            customerPhone: input.customerPhone.trim(),
            recipientName,
            recipientPhone,
            deliveryAddress: input.deliveryAddress?.trim() || null,
            deliveryZoneCode: zone?.code ?? null,
          },
          items: {
            create: pricedLines.map((l) => ({
              productId: l.productId,
              variantId: l.variantId,
              customCakeId: l.customCakeId,
              titleSnapshotVi: l.titleSnapshotVi,
              titleSnapshotEn: l.titleSnapshotEn,
              skuSnapshot: l.skuSnapshot,
              imageUrlSnapshot: l.imageUrlSnapshot,
              quantity: l.quantity,
              unitPriceVnd: l.unitPriceVnd,
              accessoriesPriceVnd: l.accessoriesPriceVnd,
              totalPriceVnd: l.totalPriceVnd,
              inscriptionText: l.inscriptionText,
              accessoriesSnapshot: l.accessoriesSnapshot,
              configurationSnapshot: l.configurationSnapshot,
            })),
          },
          statusHistory: {
            create: {
              fromStatus: null,
              toStatus: OrderStatus.PENDING_CONFIRMATION,
              changedById: input.userId ?? null,
              note:
                input.locale === "vi"
                  ? "Khách hàng đã đặt đơn thành công."
                  : "Order submitted by customer.",
            },
          },
          payments: {
            create: {
              provider: input.paymentMethod,
              status:
                input.paymentMethod === PaymentMethod.COD
                  ? PaymentStatus.UNPAID
                  : PaymentStatus.PENDING,
              amountVnd: pricing.totalVnd,
              externalReference: `PAY-${orderNumber}`,
              bankTransferRef:
                input.paymentMethod === PaymentMethod.BANK_TRANSFER
                  ? `${settings.bankTransferPrefix} ${orderNumber}`
                  : null,
            },
          },
        },
        include: { items: true, payments: true },
      });

      // Atomically deduct redeemed Maison Rewards points
      if (pricing.pointsRedeemed > 0 && input.userId) {
        try {
          await redeemPointsInTx(tx, {
            userId: input.userId,
            orderId: order.id,
            orderNumber: order.orderNumber,
            points: pricing.pointsRedeemed,
            discountVnd: pricing.pointsDiscountVnd,
          });
        } catch {
          throw new OrderDomainError(
            "INSUFFICIENT_LOYALTY_POINTS",
            "Số dư điểm không đủ do có giao dịch đồng thời. Vui lòng thử lại.",
            "Insufficient loyalty balance due to a concurrent transaction. Please retry.",
            409
          );
        }
      }

      // Mark custom cakes as ORDERED
      const customIds = pricedLines
        .map((l) => l.customCakeId)
        .filter((id): id is string => Boolean(id));
      if (customIds.length > 0) {
        await tx.customCake.updateMany({
          where: { id: { in: customIds } },
          data: { status: "ORDERED" },
        });
      }

      // Record coupon redemption & increment usage atomically
      if (couponRecord && pricing.discountVnd > 0) {
        if (couponRecord.usageLimit !== null) {
          const updatedCoupon = await tx.$executeRaw(
            Prisma.sql`
              UPDATE "Coupon"
              SET "usedCount" = "usedCount" + 1
              WHERE "id" = ${couponRecord.id}
                AND "usedCount" < "usageLimit"
            `
          );
          if (updatedCoupon === 0) {
            throw new OrderDomainError(
              "COUPON_USAGE_LIMIT_REACHED",
              "Mã giảm giá đã hết lượt sử dụng.",
              "Voucher usage limit has been reached.",
              409
            );
          }
        } else {
          await tx.coupon.update({
            where: { id: couponRecord.id },
            data: { usedCount: { increment: 1 } },
          });
        }

        await tx.couponRedemption.create({
          data: {
            couponId: couponRecord.id,
            orderId: order.id,
            userId: input.userId ?? null,
            customerEmail: normalizedEmail,
            discountAppliedVnd: pricing.discountVnd,
          },
        });
      }

      // Notification inside customer account
      if (input.userId) {
        await tx.userNotification.create({
          data: {
            userId: input.userId,
            orderId: order.id,
            titleVi: `Đã tiếp nhận đơn hàng #${order.orderNumber}`,
            titleEn: `Order #${order.orderNumber} Received`,
            bodyVi: `Đơn bánh nhận ngày ${order.deliveryDate} (${slot.labelVi}) đang chờ cửa hàng xác nhận.`,
            bodyEn: `Your cake order scheduled for ${order.deliveryDate} (${slot.labelEn}) is awaiting confirmation.`,
            linkUrl: `/track-order?code=${order.orderNumber}`,
          },
        });
      }

      // Clear cart
      await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
      await tx.cart.update({ where: { id: cart.id }, data: { couponCode: null } });

      return order;
    },
    { maxWait: 10000, timeout: 20000 }
  );

  // Enqueue & dispatch ORDER_RECEIVED email OUTSIDE transaction so email failure never cancels the order
  const emailData = buildOrderEmailData(createdOrder);
  const rendered = renderOrderLifecycleEmail("ORDER_RECEIVED", emailData);
  const mailResult = await queueAndDispatchEmail({
    dedupeKey: `order:${createdOrder.id}:ORDER_RECEIVED`,
    toEmail: createdOrder.customerEmail,
    locale: createdOrder.locale,
    templateType: EmailTemplateType.ORDER_RECEIVED,
    subject: rendered.subject,
    htmlBody: rendered.htmlBody,
    textBody: rendered.textBody,
    orderId: createdOrder.id,
    userId: createdOrder.userId,
  });

  return {
    order: createdOrder,
    deduplicated: false,
    emailDispatched: mailResult.sentImmediately,
  };
}

export async function transitionOrderStatus(params: {
  orderId: string;
  toStatus: OrderStatus;
  actor: { id: string; email: string; role: "CUSTOMER" | "STAFF" | "ADMIN" };
  note?: string | null;
  cancellationReason?: string | null;
}) {
  const existing = await prisma.order.findUnique({
    where: { id: params.orderId },
    include: { items: true },
  });
  if (!existing) {
    throw new OrderDomainError("NOT_FOUND", "Không tìm thấy đơn hàng.", "Order not found.", 404);
  }

  const allowed = ORDER_TRANSITIONS[existing.status] ?? [];
  if (!allowed.includes(params.toStatus)) {
    throw new OrderDomainError(
      "INVALID_TRANSITION",
      `Không thể chuyển trạng thái từ ${existing.status} sang ${params.toStatus}.`,
      `Invalid state transition from ${existing.status} to ${params.toStatus}.`,
      400
    );
  }

  const { updated, loyaltyResult } = await prisma.$transaction(async (tx) => {
    const order = await tx.order.update({
      where: { id: existing.id },
      data: {
        status: params.toStatus,
        confirmedAt:
          params.toStatus === OrderStatus.CONFIRMED ? new Date() : existing.confirmedAt,
        completedAt:
          params.toStatus === OrderStatus.COMPLETED ? new Date() : existing.completedAt,
        cancelledAt:
          params.toStatus === OrderStatus.CANCELLED ? new Date() : existing.cancelledAt,
        cancellationReason:
          params.toStatus === OrderStatus.CANCELLED
            ? params.cancellationReason ?? params.note ?? existing.cancellationReason
            : existing.cancellationReason,
      },
      include: { items: true, payments: true },
    });

    await tx.orderStatusHistory.create({
      data: {
        orderId: order.id,
        fromStatus: existing.status,
        toStatus: params.toStatus,
        changedById: params.actor.id,
        note: params.note ?? params.cancellationReason ?? null,
      },
    });

    let awardRes: { awarded: boolean; points: number; upgradedTier?: string | null } = {
      awarded: false,
      points: 0,
    };

    // Refund redeemed points when a valid order is cancelled
    if (params.toStatus === OrderStatus.CANCELLED) {
      await refundRedeemedPointsInTx(tx, {
        id: existing.id,
        orderNumber: existing.orderNumber,
        userId: existing.userId,
        pointsRedeemed: existing.pointsRedeemed,
      });
    }

    // Award loyalty points when order reaches COMPLETED and is already PAID
    if (params.toStatus === OrderStatus.COMPLETED) {
      awardRes = await awardOrderPointsIfEligible(order.id, tx);
    }

    if (order.userId) {
      await tx.userNotification.create({
        data: {
          userId: order.userId,
          orderId: order.id,
          titleVi: `Cập nhật đơn #${order.orderNumber}`,
          titleEn: `Order #${order.orderNumber} updated`,
          bodyVi: params.note || `Trạng thái mới: ${params.toStatus}`,
          bodyEn: params.note || `New status: ${params.toStatus}`,
          linkUrl: `/track-order?code=${order.orderNumber}`,
        },
      });
    }

    const refreshed = await tx.order.findUniqueOrThrow({
      where: { id: order.id },
      include: { items: true, payments: true },
    });

    return { updated: refreshed, loyaltyResult: awardRes };
  });

  await recordAuditLog({
    actor: params.actor,
    action: `ORDER_STATUS_${params.toStatus}`,
    entityType: "Order",
    entityId: updated.id,
    metadata: {
      from: existing.status,
      to: params.toStatus,
      note: params.note,
      pointsAwarded: loyaltyResult.points,
    },
  });

  // Simplified 4-group email flow (Section 13): auto-send ORDER_CONFIRMED upon confirmation
  let emailDispatched = false;
  if (params.toStatus === OrderStatus.CONFIRMED) {
    const emailData = buildOrderEmailData(updated);
    const rendered = renderOrderLifecycleEmail("ORDER_CONFIRMED", emailData);
    const mail = await queueAndDispatchEmail({
      dedupeKey: `order:${updated.id}:ORDER_CONFIRMED`,
      toEmail: updated.customerEmail,
      locale: updated.locale,
      templateType: EmailTemplateType.ORDER_CONFIRMED,
      subject: rendered.subject,
      htmlBody: rendered.htmlBody,
      textBody: rendered.textBody,
      orderId: updated.id,
      userId: updated.userId,
    });
    emailDispatched = mail.sentImmediately;
  }

  return { order: updated, emailDispatched, loyaltyResult };
}
