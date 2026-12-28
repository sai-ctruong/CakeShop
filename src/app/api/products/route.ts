import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { evaluateSlotLeadTime } from "@/lib/timezone";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") || "").trim();
  const category = (searchParams.get("category") || "").trim();
  const flavor = (searchParams.get("flavor") || "").trim();
  const occasion = (searchParams.get("occasion") || "").trim();
  const sizeStr = (searchParams.get("size") || "").trim();
  const minPriceStr = searchParams.get("minPrice");
  const maxPriceStr = searchParams.get("maxPrice");
  const dateStr = (searchParams.get("date") || "").trim();
  const slotId = (searchParams.get("slotId") || "").trim();
  const sort = searchParams.get("sort") || "featured";
  const page = Math.max(1, Number(searchParams.get("page") || 1));
  const limit = Math.min(30, Math.max(1, Number(searchParams.get("limit") || 15)));
  const seasonal = searchParams.get("seasonal") === "true";

  const where: Prisma.ProductWhereInput = {};

  if (q) {
    where.OR = [
      { sku: { contains: q, mode: "insensitive" } },
      { slug: { contains: q, mode: "insensitive" } },
      {
        translations: {
          some: {
            OR: [
              { name: { contains: q, mode: "insensitive" } },
              { shortDescription: { contains: q, mode: "insensitive" } },
              { ingredients: { contains: q, mode: "insensitive" } },
            ],
          },
        },
      },
    ];
  }

  if (category) {
    where.category = { slug: category };
  }
  if (flavor) {
    where.flavors = { has: flavor };
  }
  if (occasion) {
    where.occasions = { has: occasion };
  }
  if (seasonal) {
    where.isSeasonal = true;
  }
  if (sizeStr && !Number.isNaN(Number(sizeStr))) {
    where.variants = {
      some: { sizeCm: Number(sizeStr), isAvailable: true },
    };
  }
  if (minPriceStr || maxPriceStr) {
    where.basePriceVnd = {
      ...(minPriceStr ? { gte: Number(minPriceStr) } : {}),
      ...(maxPriceStr ? { lte: Number(maxPriceStr) } : {}),
    };
  }

  let orderBy: Prisma.ProductOrderByWithRelationInput[] = [
    { isFeatured: "desc" },
    { sortOrder: "asc" },
  ];
  if (sort === "price_asc") orderBy = [{ basePriceVnd: "asc" }];
  else if (sort === "price_desc") orderBy = [{ basePriceVnd: "desc" }];
  else if (sort === "newest") orderBy = [{ createdAt: "desc" }];

  let products = await prisma.product.findMany({
    where,
    orderBy,
    include: {
      category: { include: { translations: true } },
      translations: true,
      images: { orderBy: { sortOrder: "asc" } },
      variants: { where: { isAvailable: true }, orderBy: { sortOrder: "asc" } },
      reviews: { where: { status: "APPROVED" }, select: { rating: true } },
    },
  });

  // Optional delivery date + slot eligibility filtering based on real preparationHours & capacity
  if (dateStr) {
    const [settings, slot, caps] = await Promise.all([
      prisma.storeSettings.findUnique({ where: { id: "default" } }),
      slotId
        ? prisma.deliverySlot.findUnique({ where: { id: slotId } })
        : prisma.deliverySlot.findFirst({
            where: { isActive: true },
            orderBy: { sortOrder: "desc" },
          }),
      prisma.productionCapacity.findMany({ where: { date: dateStr } }),
    ]);

    const dailyCap = caps.find((c) => c.slotKey === "DAILY");
    const slotCap = slot ? caps.find((c) => c.slotKey === slot.id) : undefined;
    const isDayBlocked =
      (dailyCap?.isClosed ?? false) ||
      (dailyCap ? dailyCap.bookedCakes >= dailyCap.maxCakes : false);
    const isSlotBlocked =
      (slotCap?.isClosed ?? false) ||
      (slotCap ? slotCap.bookedCakes >= slotCap.maxCakes : false);

    if (isDayBlocked || isSlotBlocked || !slot) {
      products = [];
    } else {
      const allowRush =
        (dailyCap?.allowRushOrders ?? true) && (slotCap?.allowRushOrders ?? true);
      products = products.filter((p) => {
        if (!p.isAvailable) return false;
        const evalRes = evaluateSlotLeadTime({
          dateStr,
          slotStartTime: slot.startTime,
          requiredPrepHours: p.preparationHours,
          rushThresholdHours: settings?.rushOrderHoursThreshold ?? 4,
          allowRush,
        });
        return evalRes.eligible;
      });
    }
  }

  const total = products.length;
  const start = (page - 1) * limit;
  const paginated = products.slice(start, start + limit);

  return NextResponse.json({
    products: paginated,
    total,
    page,
    limit,
    hasMore: start + paginated.length < total,
  });
}
