import { describe, it, expect, afterAll } from "vitest";
import crypto from "crypto";
import fs from "fs";
import path from "path";

// Load .env cleanly without external dotenv package
const envPath = path.resolve(process.cwd(), ".env");
if (fs.existsSync(envPath) && !process.env.DATABASE_URL) {
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const m = line.match(/^([A-Z0-9_]+)="?([^"]*)"?$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
  }
}

import {
  DeliveryMethod,
  EmailOutboxStatus,
  EmailTemplateType,
  Locale,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { mergeGuestCartIntoUserCart } from "@/lib/cart-merge";
import {
  createOrderFromCart,
  OrderDomainError,
  transitionOrderStatus,
} from "@/lib/order-service";
import { awardOrderPointsIfEligible } from "@/lib/loyalty";
import { generateExcelWorkbook } from "@/lib/excel-export";
import { addDaysToYmd, getVietnamClock } from "@/lib/timezone";
import { enqueueEmail, dispatchSingleOutboxEmail } from "@/lib/email-outbox";

const testPrefix = `vitest-${Date.now()}`;
const createdUserIds: string[] = [];
const createdOrderIds: string[] = [];
const createdOutboxIds: string[] = [];

afterAll(async () => {
  if (createdOutboxIds.length > 0) {
    await prisma.emailOutbox.deleteMany({
      where: { id: { in: createdOutboxIds } },
    });
  }
  if (createdOrderIds.length > 0) {
    await prisma.emailOutbox.deleteMany({
      where: { orderId: { in: createdOrderIds } },
    });
    await prisma.order.deleteMany({ where: { id: { in: createdOrderIds } } });
  }
  if (createdUserIds.length > 0) {
    await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } });
  }
  await prisma.$disconnect();
});

describe("PostgreSQL Integration — Core Bakery, Loyalty & Excel Invariants", () => {
  it("seeds 5 approachable categories and 15 unique cakes with distinct images & exact demo prices", async () => {
    const [categories, products] = await Promise.all([
      prisma.category.findMany({ where: { isActive: true }, include: { translations: true } }),
      prisma.product.findMany({
        include: { images: { where: { isPrimary: true } }, translations: true },
      }),
    ]);

    expect(categories.length).toBe(5);
    expect(products.length).toBeGreaterThanOrEqual(15);

    const primaryImageUrls = new Set(products.map((p) => p.images[0]?.url));
    expect(primaryImageUrls.size).toBe(products.length);

    const bySlug = new Map(products.map((p) => [p.slug, p.basePriceVnd]));
    expect(bySlug.get("strawberry-symphony")).toBe(420000);
    expect(bySlug.get("midnight-chocolate")).toBe(450000);
    expect(bySlug.get("pistachio-royale")).toBe(550000);
    expect(bySlug.get("vanilla-pearl")).toBe(350000);
    expect(bySlug.get("celebration-royale")).toBe(850000);

    const strawberryVi = products
      .find((p) => p.slug === "strawberry-symphony")
      ?.translations.find((t) => t.locale === "vi")?.name;
    expect(strawberryVi).toBe("Bánh kem dâu tây");
  });

  it("merges guest cart deterministically into user cart on login", async () => {
    const product = await prisma.product.findFirstOrThrow({
      where: { slug: "strawberry-symphony" },
      include: { variants: true },
    });

    const user = await prisma.user.create({
      data: {
        email: `${testPrefix}-merge@maison.local`,
        name: "Merge Customer",
        passwordHash: "hash",
      },
    });
    createdUserIds.push(user.id);

    const guestToken = `guest-${crypto.randomBytes(12).toString("hex")}`;
    await prisma.cart.create({
      data: {
        guestToken,
        couponCode: "MAISON10",
        items: {
          create: {
            productId: product.id,
            variantId: product.variants[0].id,
            quantity: 2,
            inscriptionText: "Happy Day",
            accessories: ["number-candle"],
          },
        },
      },
    });

    await prisma.cart.create({
      data: {
        userId: user.id,
        items: {
          create: {
            productId: product.id,
            variantId: product.variants[0].id,
            quantity: 1,
            inscriptionText: "Happy Day",
            accessories: ["number-candle"],
          },
        },
      },
    });

    const merged = await mergeGuestCartIntoUserCart(user.id, guestToken);
    const items = await prisma.cartItem.findMany({ where: { cartId: merged.id } });
    expect(items).toHaveLength(1);
    expect(items[0].quantity).toBe(3);
    expect(merged.couponCode).toBe("MAISON10");
  });

  it("enforces idempotency, server-side pricing, snapshot freeze, and full Maison Rewards earn/redeem/refund lifecycle", async () => {
    const product = await prisma.product.findFirstOrThrow({
      where: { slug: "midnight-chocolate" }, // 450,000đ exact spec example!
      include: { variants: { orderBy: { sortOrder: "asc" } } },
    });
    const slot = await prisma.deliverySlot.findFirstOrThrow({
      where: { isActive: true },
      orderBy: { sortOrder: "desc" },
    });
    const zone = await prisma.deliveryZone.findFirstOrThrow({
      where: { code: "INNER_CORE" },
    });

    const user = await prisma.user.create({
      data: {
        email: `${testPrefix}-loyalty@maison.local`,
        name: "Loyalty Customer",
        passwordHash: "hash",
      },
    });
    createdUserIds.push(user.id);

    // Order 1: 450,000đ cake + 35,000đ delivery = 485,000đ
    await prisma.cart.create({
      data: {
        userId: user.id,
        items: {
          create: {
            productId: product.id,
            variantId: product.variants[0].id,
            quantity: 1,
          },
        },
      },
    });

    const futureDate = addDaysToYmd(getVietnamClock().dateStr, 3);
    const idk = `idk-${testPrefix}`;

    const first = await createOrderFromCart({
      idempotencyKey: idk,
      userId: user.id,
      locale: Locale.vi,
      customerName: "Loyalty Customer",
      customerEmail: user.email,
      customerPhone: "0909123456",
      deliveryMethod: DeliveryMethod.DELIVERY,
      deliveryZoneId: zone.id,
      deliveryAddress: "42 Xuan Thuy, Thao Dien",
      deliveryDate: futureDate,
      deliverySlotId: slot.id,
      paymentMethod: PaymentMethod.COD,
    });
    createdOrderIds.push(first.order.id);
    expect(first.deduplicated).toBe(false);
    expect(first.order.subtotalVnd).toBe(450000);
    expect(first.order.totalVnd).toBe(485000);
    expect(first.order.pointsEarned).toBe(0); // Not earned until COMPLETED + PAID!

    // Duplicate idempotencyKey returns same order
    const dup = await createOrderFromCart({
      idempotencyKey: idk,
      userId: user.id,
      locale: Locale.vi,
      customerName: "Loyalty Customer",
      customerEmail: user.email,
      customerPhone: "0909123456",
      deliveryMethod: DeliveryMethod.DELIVERY,
      deliveryZoneId: zone.id,
      deliveryAddress: "42 Xuan Thuy, Thao Dien",
      deliveryDate: futureDate,
      deliverySlotId: slot.id,
      paymentMethod: PaymentMethod.COD,
    });
    expect(dup.deduplicated).toBe(true);
    expect(dup.order.id).toBe(first.order.id);

    // Illegal jump PENDING -> COMPLETED rejected
    await expect(
      transitionOrderStatus({
        orderId: first.order.id,
        toStatus: OrderStatus.COMPLETED,
        actor: { id: user.id, email: user.email, role: "ADMIN" },
      })
    ).rejects.toBeInstanceOf(OrderDomainError);

    // Confirm -> In Production -> Completed (still UNPAID => 0 points!)
    await transitionOrderStatus({
      orderId: first.order.id,
      toStatus: OrderStatus.CONFIRMED,
      actor: { id: user.id, email: user.email, role: "ADMIN" },
    });
    await transitionOrderStatus({
      orderId: first.order.id,
      toStatus: OrderStatus.IN_PRODUCTION,
      actor: { id: user.id, email: user.email, role: "ADMIN" },
    });
    await transitionOrderStatus({
      orderId: first.order.id,
      toStatus: OrderStatus.COMPLETED,
      actor: { id: user.id, email: user.email, role: "ADMIN" },
    });

    const unpaidAward = await awardOrderPointsIfEligible(first.order.id);
    expect(unpaidAward.awarded).toBe(false);

    // Mark order PAID -> awards exactly 45 points (450,000 / 10,000; shipping excluded!)
    await prisma.order.update({
      where: { id: first.order.id },
      data: { paymentStatus: PaymentStatus.PAID, paidAmountVnd: 485000 },
    });
    const paidAward = await awardOrderPointsIfEligible(first.order.id);
    expect(paidAward.awarded).toBe(true);
    expect(paidAward.points).toBe(45);

    // Re-running award is strictly idempotent (never double-credits)
    const retryAward = await awardOrderPointsIfEligible(first.order.id);
    expect(retryAward.awarded).toBe(false);

    const accAfterEarn = await prisma.loyaltyAccount.findUniqueOrThrow({
      where: { userId: user.id },
    });
    expect(accAfterEarn.pointsBalance).toBe(45);
    expect(accAfterEarn.lifetimePoints).toBe(45);
    expect(accAfterEarn.tier).toBe("MEMBER");

    // Order 2: Redeem all 45 points (= 22,500đ discount) -> cancel -> points refunded cleanly!
    await prisma.cartItem.create({
      data: {
        cart: { connect: { userId: user.id } },
        product: { connect: { id: product.id } },
        variant: { connect: { id: product.variants[0].id } },
        quantity: 1,
      },
    });
    const order2 = await createOrderFromCart({
      idempotencyKey: `redeem-${testPrefix}`,
      userId: user.id,
      locale: Locale.vi,
      customerName: "Loyalty Customer",
      customerEmail: user.email,
      customerPhone: "0909123456",
      deliveryMethod: DeliveryMethod.PICKUP,
      deliveryDate: futureDate,
      deliverySlotId: slot.id,
      paymentMethod: PaymentMethod.COD,
      pointsToRedeem: 45,
    });
    createdOrderIds.push(order2.order.id);

    expect(order2.order.pointsRedeemed).toBe(45);
    expect(order2.order.pointsDiscountVnd).toBe(22500);
    expect(order2.order.totalVnd).toBe(427500);

    const accAfterRedeem = await prisma.loyaltyAccount.findUniqueOrThrow({
      where: { userId: user.id },
    });
    expect(accAfterRedeem.pointsBalance).toBe(0);

    // Cancel order2 -> restores 45 redeemed points!
    await transitionOrderStatus({
      orderId: order2.order.id,
      toStatus: OrderStatus.CANCELLED,
      actor: { id: user.id, email: user.email, role: "CUSTOMER" },
      cancellationReason: "Customer changed plan",
    });

    const accAfterRefund = await prisma.loyaltyAccount.findUniqueOrThrow({
      where: { userId: user.id },
    });
    expect(accAfterRefund.pointsBalance).toBe(45);
  });

  it("generates valid formatted Excel (.xlsx) workbooks for all 5 admin report types", async () => {
    for (const type of [
      "products",
      "orders",
      "customers",
      "revenue",
      "loyalty",
    ] as const) {
      const { buffer, filename } = await generateExcelWorkbook({ type });
      expect(filename).toMatch(/\.xlsx$/);
      expect(buffer.length).toBeGreaterThan(2000);
      // XLSX files are OpenXML ZIP archives starting with magic bytes "PK" (0x50, 0x4B)
      expect(buffer[0]).toBe(0x50);
      expect(buffer[1]).toBe(0x4b);
    }
  });

  it("handles email delivery failure honestly without marking SENT", async () => {
    const prevPort = process.env.SMTP_PORT;
    process.env.SMTP_PORT = "59999";

    const row = await enqueueEmail({
      dedupeKey: `fail-test-${testPrefix}`,
      toEmail: "retry-test@maison.local",
      locale: Locale.vi,
      templateType: EmailTemplateType.ORDER_RECEIVED,
      subject: "Retry Verification",
      htmlBody: "<p>Test</p>",
      textBody: "Test",
    });
    createdOutboxIds.push(row.id);

    const res = await dispatchSingleOutboxEmail(row.id);
    expect(res.sent).toBe(false);

    const afterFail = await prisma.emailOutbox.findUniqueOrThrow({
      where: { id: row.id },
    });
    expect(afterFail.status).not.toBe(EmailOutboxStatus.SENT);
    expect(afterFail.attempts).toBe(1);
    expect(afterFail.lastError).toBeTruthy();

    process.env.SMTP_PORT = prevPort;
  });
});
