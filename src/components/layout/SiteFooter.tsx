"use client";

import { useTranslations } from "next-intl";
import { CakeSlice, Clock, Mail, MapPin, Phone } from "lucide-react";
import { Link, usePathname } from "@/i18n/navigation";

export function SiteFooter() {
  const t = useTranslations("footer");
  const tNav = useTranslations("nav");
  const tBrand = useTranslations("brand");
  const pathname = usePathname();

  if (pathname.startsWith("/admin")) return null;

  return (
    <footer className="border-t border-border bg-surface text-ink">
      <div className="mx-auto max-w-[1280px] px-4 py-12 sm:px-6 lg:py-14">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {/* Brand & Store Info */}
          <div className="sm:col-span-2 lg:col-span-1">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-white dark:text-[#18151B]">
                <CakeSlice className="h-5 w-5" />
              </span>
              <span className="font-heading text-lg font-extrabold tracking-tight text-ink">
                {tBrand("name")}
              </span>
            </Link>
            <p className="mt-3 text-sm leading-relaxed text-ink-muted">
              {tBrand("tagline")}
            </p>
            <ul className="mt-4 space-y-2 text-sm text-ink-muted">
              <li className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <span>{tBrand("address")}</span>
              </li>
              <li className="flex items-center gap-2">
                <Clock className="h-4 w-4 shrink-0 text-primary" />
                <span>{tBrand("hours")}</span>
              </li>
              <li className="flex items-center gap-2">
                <Phone className="h-4 w-4 shrink-0 text-primary" />
                <a href="tel:02838226868" className="hover:text-primary">
                  {tBrand("phone")}
                </a>
              </li>
              <li className="flex items-center gap-2">
                <Mail className="h-4 w-4 shrink-0 text-primary" />
                <a href="mailto:atelier@maisondecake.vn" className="hover:text-primary">
                  {tBrand("email")}
                </a>
              </li>
            </ul>
          </div>

          {/* Shop Navigation */}
          <div>
            <h3 className="text-sm font-bold text-ink">{t("shopInfo")}</h3>
            <ul className="mt-3.5 space-y-2.5 text-sm text-ink-muted">
              <li>
                <Link href="/shop" className="transition-colors hover:text-primary">
                  {tNav("shop")}
                </Link>
              </li>
              <li>
                <Link href="/studio" className="transition-colors hover:text-primary">
                  {tNav("studio")}
                </Link>
              </li>
              <li>
                <Link href="/track-order" className="transition-colors hover:text-primary">
                  {tNav("trackOrder")}
                </Link>
              </li>
              <li>
                <Link href="/account?tab=rewards" className="transition-colors hover:text-primary">
                  Maison Rewards
                </Link>
              </li>
              <li>
                <Link href="/contact" className="transition-colors hover:text-primary">
                  {tNav("contact")}
                </Link>
              </li>
            </ul>
          </div>

          {/* Policies */}
          <div>
            <h3 className="text-sm font-bold text-ink">{t("policies")}</h3>
            <ul className="mt-3.5 space-y-2.5 text-sm text-ink-muted">
              <li>
                <Link href="/faq" className="transition-colors hover:text-primary">
                  {t("orderPolicy")} & {t("faq")}
                </Link>
              </li>
              <li>
                <Link href="/shipping-policy" className="transition-colors hover:text-primary">
                  {t("shippingPolicy")}
                </Link>
              </li>
              <li>
                <Link href="/refund-policy" className="transition-colors hover:text-primary">
                  {t("refundPolicy")}
                </Link>
              </li>
              <li>
                <Link href="/privacy-policy" className="transition-colors hover:text-primary">
                  {t("privacyPolicy")}
                </Link>
              </li>
              <li>
                <Link href="/terms" className="transition-colors hover:text-primary">
                  {t("terms")}
                </Link>
              </li>
            </ul>
          </div>

          {/* Social & Quick Connect */}
          <div>
            <h3 className="text-sm font-bold text-ink">{t("connect")}</h3>
            <p className="mt-3.5 text-sm text-ink-muted">
              Instagram · Facebook · Hotline
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <a
                href="https://www.facebook.com"
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-full border border-border bg-bg px-3.5 py-1.5 text-xs font-semibold text-ink transition-colors hover:border-primary hover:bg-primary-soft hover:text-primary"
              >
                Facebook
              </a>
              <a
                href="https://www.instagram.com"
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-full border border-border bg-bg px-3.5 py-1.5 text-xs font-semibold text-ink transition-colors hover:border-primary hover:bg-primary-soft hover:text-primary"
              >
                Instagram
              </a>
              <a
                href="mailto:atelier@maisondecake.vn"
                className="rounded-full border border-border bg-bg px-3.5 py-1.5 text-xs font-semibold text-ink transition-colors hover:border-primary hover:bg-primary-soft hover:text-primary"
              >
                Email
              </a>
            </div>
          </div>
        </div>

        <div className="mt-10 border-t border-border pt-6 text-center text-xs text-ink-muted">
          <p>{t("copyright", { year: new Date().getFullYear() })}</p>
        </div>
      </div>
    </footer>
  );
}
