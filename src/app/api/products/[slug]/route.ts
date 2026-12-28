import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const product = await prisma.product.findUnique({
    where: { slug },
    include: {
      category: { include: { translations: true } },
      translations: true,
      images: { orderBy: { sortOrder: "asc" } },
      variants: { where: { isAvailable: true }, orderBy: { sortOrder: "asc" } },
      reviews: {
        where: { status: "APPROVED" },
        orderBy: { createdAt: "desc" },
        include: {
          user: { select: { name: true } },
        },
      },
    },
  });

  if (!product) {
    return NextResponse.json({ error: "Product not found" }, { status: 404 });
  }

  const related = await prisma.product.findMany({
    where: {
      id: { not: product.id },
      isAvailable: true,
      OR: [
        { categoryId: product.categoryId },
        { flavors: { hasSome: product.flavors } },
      ],
    },
    take: 4,
    orderBy: { isFeatured: "desc" },
    include: {
      translations: true,
      images: { orderBy: { sortOrder: "asc" } },
      variants: { where: { isAvailable: true }, orderBy: { sortOrder: "asc" } },
    },
  });

  return NextResponse.json({ product, related });
}
