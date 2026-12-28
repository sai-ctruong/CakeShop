import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { NextIntlClientProvider, hasLocale } from "next-intl";
import { getMessages, setRequestLocale } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { AppProviders } from "@/components/providers/AppProviders";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { CartDrawer } from "@/components/layout/CartDrawer";
import { ToastBanner } from "@/components/layout/ToastBanner";
import { QuickViewModal } from "@/components/storefront/QuickViewModal";
import { FlyToCartLayer } from "@/components/motion/FlyToCartLayer";

const APP_URL = process.env.NEXT_PUBLIC_APP_URL || "http://127.0.0.1:3000";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const isVi = locale === "vi";

  return {
    metadataBase: new URL(APP_URL),
    title: {
      default: isVi
        ? "MAISON DE CAKE — Tiệm Bánh Kem Tươi & Thiết Kế Theo Yêu Cầu"
        : "MAISON DE CAKE — Fresh Handcrafted Cakes & Custom Cake Studio",
      template: "%s · MAISON DE CAKE",
    },
    description: isVi
      ? "Đặt bánh kem tươi nướng mới mỗi ngày tại Maison de Cake. 15 mẫu bánh ngon mắt, tự thiết kế bánh trực tuyến và tích điểm đổi quà Maison Rewards."
      : "Order fresh handcrafted cakes daily from Maison de Cake. 15 signature cakes, 4-step interactive Cake Studio, and Maison Rewards loyalty points.",
    alternates: {
      canonical: `/${locale}`,
      languages: {
        "vi-VN": "/vi",
        en: "/en",
      },
    },
    openGraph: {
      type: "website",
      locale: isVi ? "vi_VN" : "en_US",
      siteName: "MAISON DE CAKE",
      images: [
        {
          url: "/images/brand/hero-patisserie.jpg",
          width: 1408,
          height: 768,
          alt: "MAISON DE CAKE",
        },
      ],
    },
  };
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  setRequestLocale(locale);
  const messages = await getMessages();

  return (
    <NextIntlClientProvider locale={locale} messages={messages}>
      <AppProviders>
        <FlyToCartLayer />
        <div className="flex min-h-screen flex-col">
          <SiteHeader />
          <main className="flex-1">{children}</main>
          <SiteFooter />
        </div>
        <CartDrawer />
        <QuickViewModal />
        <ToastBanner />
      </AppProviders>
    </NextIntlClientProvider>
  );
}
