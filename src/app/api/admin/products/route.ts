import { NextResponse } from "next/server";
import { z } from "zod";
import { Locale, ProductImageKind } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { recordAuditLog, requireRoleApi } from "@/lib/auth-guards";
import { slugify } from "@/lib/format";

export async function GET() {
  const { errorResponse } = await requireRoleApi(["ADMIN"]);
  if (errorResponse) return errorResponse;

  const [products, categories] = await Promise.all([
    prisma.product.findMany({
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
      include: {
        category: { include: { translations: true } },
        translations: true,
        images: { orderBy: { sortOrder: "asc" } },
        variants: { orderBy: { sortOrder: "asc" } },
      },
    }),
    prisma.category.findMany({
      orderBy: { sortOrder: "asc" },
      include: { translations: true },
    }),
  ]);

  return NextResponse.json({ products, categories });
}

const createProductSchema = z.object({
  sku: z.string().trim().min(2).max(40),
  slug: z.string().trim().optional(),
  categoryId: z.string().min(1),
  basePriceVnd: z.number().int().min(50000),
  preparationHours: z.number().int().min(2).max(168).default(4),
  isAvailable: z.boolean().default(true),
  isFeatured: z.boolean().default(false),
  isSeasonal: z.boolean().default(false),
  isMultiTier: z.boolean().default(false),
  occasions: z.array(z.string()).default(["birthday"]),
  flavors: z.array(z.string()).default(["vanilla"]),
  nameVi: z.string().trim().min(2).max(120),
  nameEn: z.string().trim().min(2).max(120),
  shortDescriptionVi: z.string().trim().min(5).max(300),
  shortDescriptionEn: z.string().trim().min(5).max(300),
  descriptionVi: z.string().trim().min(10).max(2000),
  descriptionEn: z.string().trim().min(10).max(2000),
  spongeTypeVi: z.string().trim().min(2).max(140),
  spongeTypeEn: z.string().trim().min(2).max(140),
  creamTypeVi: z.string().trim().min(2).max(140),
  creamTypeEn: z.string().trim().min(2).max(140),
  ingredientsVi: z.string().trim().min(5).max(1000),
  ingredientsEn: z.string().trim().min(5).max(1000),
  allergensVi: z.string().trim().min(2).max(400),
  allergensEn: z.string().trim().min(2).max(400),
  storageVi: z.string().trim().min(5).max(600),
  storageEn: z.string().trim().min(5).max(600),
  imageUrl: z.string().min(1),
  altImageUrl: z.string().optional(),
  variants: z
    .array(
      z.object({
        sizeCm: z.number().int().min(10).max(40),
        servingsLabelVi: z.string().min(1),
        servingsLabelEn: z.string().min(1),
        flavorCode: z.string().min(1),
        flavorLabelVi: z.string().min(1),
        flavorLabelEn: z.string().min(1),
        priceVnd: z.number().int().min(50000),
      })
    )
    .min(1),
});

export async function POST(request: Request) {
  const { actor, errorResponse } = await requireRoleApi(["ADMIN"]);
  if (errorResponse || !actor) return errorResponse!;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = createProductSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const slug = d.slug ? slugify(d.slug) : slugify(d.nameEn);

  const product = await prisma.product.create({
    data: {
      sku: d.sku.toUpperCase(),
      slug,
      categoryId: d.categoryId,
      basePriceVnd: d.basePriceVnd,
      preparationHours: d.preparationHours,
      isAvailable: d.isAvailable,
      isFeatured: d.isFeatured,
      isSeasonal: d.isSeasonal,
      isMultiTier: d.isMultiTier,
      occasions: d.occasions,
      flavors: d.flavors,
      translations: {
        create: [
          {
            locale: Locale.vi,
            name: d.nameVi,
            shortDescription: d.shortDescriptionVi,
            description: d.descriptionVi,
            spongeType: d.spongeTypeVi,
            creamType: d.creamTypeVi,
            ingredients: d.ingredientsVi,
            allergens: d.allergensVi,
            storageInstructions: d.storageVi,
          },
          {
            locale: Locale.en,
            name: d.nameEn,
            shortDescription: d.shortDescriptionEn,
            description: d.descriptionEn,
            spongeType: d.spongeTypeEn,
            creamType: d.creamTypeEn,
            ingredients: d.ingredientsEn,
            allergens: d.allergensEn,
            storageInstructions: d.storageEn,
          },
        ],
      },
      images: {
        create: [
          {
            url: d.imageUrl,
            altVi: d.nameVi,
            altEn: d.nameEn,
            kind: ProductImageKind.MAIN,
            isPrimary: true,
            sortOrder: 1,
          },
          ...(d.altImageUrl
            ? [
                {
                  url: d.altImageUrl,
                  altVi: `${d.nameVi} — góc chi tiết`,
                  altEn: `${d.nameEn} — detail view`,
                  kind: ProductImageKind.DETAIL,
                  isPrimary: false,
                  sortOrder: 2,
                },
              ]
            : []),
        ],
      },
      variants: {
        create: d.variants.map((v, idx) => ({
          sku: `${d.sku.toUpperCase()}-${v.sizeCm}-${idx + 1}`,
          sizeCm: v.sizeCm,
          servingsLabelVi: v.servingsLabelVi,
          servingsLabelEn: v.servingsLabelEn,
          flavorCode: v.flavorCode,
          flavorLabelVi: v.flavorLabelVi,
          flavorLabelEn: v.flavorLabelEn,
          priceVnd: v.priceVnd,
          sortOrder: idx + 1,
        })),
      },
    },
    include: { translations: true, images: true, variants: true },
  });

  await recordAuditLog({
    actor,
    action: "PRODUCT_CREATED",
    entityType: "Product",
    entityId: product.id,
    metadata: { sku: product.sku, slug: product.slug },
  });

  return NextResponse.json({ product }, { status: 201 });
}
