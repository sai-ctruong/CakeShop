import type { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";

const APP_URL = process.env.NEXT_PUBLIC_APP_URL || "http://127.0.0.1:3000";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticPaths = [
    "",
    "/shop",
    "/studio",
    "/contact",
    "/faq",
    "/shipping-policy",
    "/refund-policy",
    "/privacy-policy",
    "/terms",
    "/track-order",
  ];

  const entries: MetadataRoute.Sitemap = [];
  for (const path of staticPaths) {
    entries.push({
      url: `${APP_URL}/vi${path}`,
      lastModified: new Date(),
      alternates: {
        languages: {
          vi: `${APP_URL}/vi${path}`,
          en: `${APP_URL}/en${path}`,
        },
      },
    });
  }

  try {
    const products = await prisma.product.findMany({
      where: { isAvailable: true },
      select: { slug: true, updatedAt: true },
    });
    for (const p of products) {
      entries.push({
        url: `${APP_URL}/vi/products/${p.slug}`,
        lastModified: p.updatedAt,
        alternates: {
          languages: {
            vi: `${APP_URL}/vi/products/${p.slug}`,
            en: `${APP_URL}/en/products/${p.slug}`,
          },
        },
      });
    }
  } catch {
    // Allow sitemap build even if DB is offline during static export
  }

  return entries;
}
