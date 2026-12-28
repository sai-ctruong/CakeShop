import { NextResponse } from "next/server";
import { z } from "zod";
import { Locale } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { recordAuditLog, requireRoleApi } from "@/lib/auth-guards";

const updateProductSchema = z.object({
  basePriceVnd: z.number().int().min(50000).optional(),
  preparationHours: z.number().int().min(2).max(168).optional(),
  isAvailable: z.boolean().optional(),
  isFeatured: z.boolean().optional(),
  isSeasonal: z.boolean().optional(),
  categoryId: z.string().optional(),
  nameVi: z.string().trim().min(2).max(120).optional(),
  nameEn: z.string().trim().min(2).max(120).optional(),
  shortDescriptionVi: z.string().trim().max(300).optional(),
  shortDescriptionEn: z.string().trim().max(300).optional(),
  ingredientsVi: z.string().trim().max(1200).optional(),
  ingredientsEn: z.string().trim().max(1200).optional(),
  primaryImageUrl: z.string().min(1).optional(),
  variants: z
    .array(
      z.object({
        id: z.string().min(1),
        priceVnd: z.number().int().min(50000),
        isAvailable: z.boolean(),
      })
    )
    .optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { actor, errorResponse } = await requireRoleApi(["ADMIN"]);
  if (errorResponse || !actor) return errorResponse!;

  const { id } = await context.params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = updateProductSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid fields", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const d = parsed.data;

  const updated = await prisma.$transaction(async (tx) => {
    const product = await tx.product.update({
      where: { id },
      data: {
        ...(d.basePriceVnd !== undefined ? { basePriceVnd: d.basePriceVnd } : {}),
        ...(d.preparationHours !== undefined
          ? { preparationHours: d.preparationHours }
          : {}),
        ...(d.isAvailable !== undefined ? { isAvailable: d.isAvailable } : {}),
        ...(d.isFeatured !== undefined ? { isFeatured: d.isFeatured } : {}),
        ...(d.isSeasonal !== undefined ? { isSeasonal: d.isSeasonal } : {}),
        ...(d.categoryId ? { categoryId: d.categoryId } : {}),
      },
    });

    if (d.nameVi || d.shortDescriptionVi || d.ingredientsVi) {
      await tx.productTranslation.update({
        where: { productId_locale: { productId: id, locale: Locale.vi } },
        data: {
          ...(d.nameVi ? { name: d.nameVi } : {}),
          ...(d.shortDescriptionVi ? { shortDescription: d.shortDescriptionVi } : {}),
          ...(d.ingredientsVi ? { ingredients: d.ingredientsVi } : {}),
        },
      });
    }

    if (d.nameEn || d.shortDescriptionEn || d.ingredientsEn) {
      await tx.productTranslation.update({
        where: { productId_locale: { productId: id, locale: Locale.en } },
        data: {
          ...(d.nameEn ? { name: d.nameEn } : {}),
          ...(d.shortDescriptionEn ? { shortDescription: d.shortDescriptionEn } : {}),
          ...(d.ingredientsEn ? { ingredients: d.ingredientsEn } : {}),
        },
      });
    }

    if (d.primaryImageUrl) {
      const existingPrimary = await tx.productImage.findFirst({
        where: { productId: id, isPrimary: true },
      });
      if (existingPrimary) {
        await tx.productImage.update({
          where: { id: existingPrimary.id },
          data: { url: d.primaryImageUrl },
        });
      }
    }

    if (d.variants) {
      for (const v of d.variants) {
        await tx.productVariant.updateMany({
          where: { id: v.id, productId: id },
          data: { priceVnd: v.priceVnd, isAvailable: v.isAvailable },
        });
      }
    }

    return tx.product.findUniqueOrThrow({
      where: { id: product.id },
      include: { translations: true, images: true, variants: true },
    });
  });

  await recordAuditLog({
    actor,
    action: "PRODUCT_UPDATED",
    entityType: "Product",
    entityId: id,
    metadata: { basePriceVnd: d.basePriceVnd, isAvailable: d.isAvailable },
  });

  return NextResponse.json({ product: updated });
}
