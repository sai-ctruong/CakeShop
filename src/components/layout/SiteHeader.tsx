"use client";

import { useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { signOut, useSession } from "next-auth/react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  Award,
  CakeSlice,
  ChevronDown,
  LogOut,
  Menu,
  Package,
  Search,
  ShieldCheck,
  ShoppingBag,
  User,
  X,
} from "lucide-react";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { ThemeToggle } from "@/components/motion/ThemeToggle";
import { useUiStore } from "@/store/ui-store";
import type { AppLocale } from "@/lib/constants";

export function SiteHeader() {
  const t = useTranslations("nav");
  const tBrand = useTranslations("brand");
  const locale = useLocale() as AppLocale;
  const pathname = usePathname();
  const router = useRouter();
  const { data: session } = useSession();

  const totalQty = useUiStore((s) => s.cart.totalQuantity);
  const setCartDrawerOpen = useUiStore((s) => s.setCartDrawerOpen);
  const searchOpen = useUiStore((s) => s.searchOpen);
  const setSearchOpen = useUiStore((s) => s.setSearchOpen);
  const mobileMenuOpen = useUiStore((s) => s.mobileMenuOpen);
  const setMobileMenuOpen = useUiStore((s) => s.setMobileMenuOpen);

  const [searchQuery, setSearchQuery] = useState("");
  const [accountOpen, setAccountOpen] = useState(false);
  const [cartPop, setCartPop] = useState(false);
  const prevQtyRef = useRef(totalQty);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const isAdminRoute = pathname.startsWith("/admin");

  useEffect(() => {
    if (totalQty > prevQtyRef.current) {
      setCartPop(true);
      const timer = window.setTimeout(() => setCartPop(false), 380);
      prevQtyRef.current = totalQty;
      return () => window.clearTimeout(timer);
    }
    prevQtyRef.current = totalQty;
  }, [totalQty]);

  useEffect(() => {
    setMobileMenuOpen(false);
    setSearchOpen(false);
    setAccountOpen(false);
  }, [pathname, setMobileMenuOpen, setSearchOpen]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setAccountOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  if (isAdminRoute) return null;

  const isAdmin = session?.user?.role === "ADMIN";

  const navLinks = [
    { href: "/" as const, label: t("home") },
    { href: "/shop" as const, label: t("shop") },
    { href: "/studio" as const, label: t("studio") },
    { href: "/track-order" as const, label: t("trackOrder") },
    { href: "/contact" as const, label: t("contact") },
  ];

  const switchLocale = (nextLocale: AppLocale) => {
    if (nextLocale === locale) return;
    document.cookie = `NEXT_LOCALE=${nextLocale}; path=/; max-age=31536000; SameSite=Lax`;
    router.replace(pathname, { locale: nextLocale });
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    setSearchOpen(false);
    router.push(q ? `/shop?q=${encodeURIComponent(q)}` : "/shop");
  };

  const handleSignOut = async () => {
    setAccountOpen(false);
    setMobileMenuOpen(false);
    await signOut({ callbackUrl: `/${locale}` });
  };

  return (
    <>
      <header className="sticky top-0 z-50 w-full border-b border-border bg-surface/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between gap-2 px-4 sm:h-[72px] sm:px-6">
          {/* Left: Mobile Hamburger + Brand Logo */}
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label={t("menu")}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border bg-bg text-ink transition-colors hover:border-primary hover:text-primary lg:hidden"
            >
              <Menu className="h-4 w-4" strokeWidth={2} />
            </button>

            <Link
              href="/"
              className="group flex min-w-0 items-center gap-2.5 focus-visible:outline-offset-4"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary text-white shadow-sm transition-transform duration-200 group-hover:scale-105 dark:text-[#18151B]">
                <CakeSlice className="h-5 w-5" strokeWidth={2} />
              </span>
              <span className="truncate font-heading text-base font-extrabold tracking-tight text-ink sm:text-lg">
                {tBrand("name")}
              </span>
            </Link>
          </div>

          {/* Center: Clean 5-item Navigation */}
          <nav aria-label="Primary" className="hidden items-center gap-1 lg:flex">
            {navLinks.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`rounded-full px-3.5 py-2 text-[15px] font-medium transition-colors ${
                    active
                      ? "bg-primary-soft font-semibold text-primary"
                      : "text-ink-muted hover:bg-bg-subtle hover:text-ink"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Right: Utilities */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label={t("searchPlaceholder")}
              className="hidden h-9 w-9 items-center justify-center rounded-full border border-border bg-bg text-ink transition-colors hover:border-primary hover:text-primary sm:flex"
            >
              <Search className="h-4 w-4" strokeWidth={2} />
            </button>

            {/* VI / EN Switcher */}
            <div
              role="group"
              aria-label="Language switcher"
              className="hidden h-9 items-center rounded-full border border-border bg-bg p-0.5 text-xs font-semibold sm:flex"
            >
              <button
                type="button"
                onClick={() => switchLocale("vi")}
                aria-pressed={locale === "vi"}
                className={`rounded-full px-2.5 py-1 transition-colors ${
                  locale === "vi"
                    ? "bg-primary text-white dark:text-[#18151B]"
                    : "text-ink-muted hover:text-ink"
                }`}
              >
                VI
              </button>
              <button
                type="button"
                onClick={() => switchLocale("en")}
                aria-pressed={locale === "en"}
                className={`rounded-full px-2.5 py-1 transition-colors ${
                  locale === "en"
                    ? "bg-primary text-white dark:text-[#18151B]"
                    : "text-ink-muted hover:text-ink"
                }`}
              >
                EN
              </button>
            </div>

            <div className="hidden sm:block">
              <ThemeToggle />
            </div>

            {/* Account Button / Dropdown */}
            {session?.user ? (
              <div ref={dropdownRef} className="relative">
                <button
                  type="button"
                  onClick={() => setAccountOpen((prev) => !prev)}
                  aria-expanded={accountOpen}
                  aria-label={t("account")}
                  className="flex h-9 items-center gap-1.5 rounded-full border border-border bg-bg px-2.5 text-sm font-semibold text-ink transition-colors hover:border-primary hover:text-primary sm:px-3.5"
                >
                  <User className="h-4 w-4 text-primary" strokeWidth={2} />
                  <span className="hidden max-w-[90px] truncate sm:inline">
                    {session.user.name?.split(" ").slice(-1)[0] || t("account")}
                  </span>
                  <ChevronDown className="hidden h-3.5 w-3.5 text-ink-muted sm:inline" />
                </button>

                <AnimatePresence>
                  {accountOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 6, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 4, scale: 0.98 }}
                      transition={{ duration: 0.16 }}
                      className="absolute right-0 mt-2 w-56 overflow-hidden rounded-2xl border border-border bg-surface p-1.5 shadow-[var(--shadow-float)]"
                    >
                      <div className="border-b border-border px-3 py-2.5">
                        <p className="truncate text-sm font-bold text-ink">
                          {session.user.name}
                        </p>
                        <p className="truncate text-xs text-ink-muted">
                          {session.user.email}
                        </p>
                      </div>
                      <div className="py-1">
                        <Link
                          href="/account?tab=profile"
                          className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-ink transition-colors hover:bg-bg-subtle"
                        >
                          <User className="h-4 w-4 text-ink-muted" />
                          {t("profile")}
                        </Link>
                        <Link
                          href="/account?tab=orders"
                          className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-ink transition-colors hover:bg-bg-subtle"
                        >
                          <Package className="h-4 w-4 text-ink-muted" />
                          {t("myOrders")}
                        </Link>
                        <Link
                          href="/account?tab=rewards"
                          className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-semibold text-primary transition-colors hover:bg-primary-soft"
                        >
                          <Award className="h-4 w-4" />
                          {t("memberPoints")}
                        </Link>
                        {isAdmin && (
                          <Link
                            href="/admin"
                            className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-semibold text-ink transition-colors hover:bg-bg-subtle"
                          >
                            <ShieldCheck className="h-4 w-4 text-primary" />
                            {t("admin")}
                          </Link>
                        )}
                      </div>
                      <div className="border-t border-border pt-1">
                        <button
                          type="button"
                          onClick={handleSignOut}
                          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm font-medium text-[var(--danger)] transition-colors hover:bg-bg-subtle"
                        >
                          <LogOut className="h-4 w-4" />
                          {t("signOut")}
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              <Link
                href="/auth/signin"
                aria-label={t("signIn")}
                className="flex h-9 items-center gap-1.5 rounded-full border border-border bg-bg px-3 text-sm font-semibold text-ink transition-colors hover:border-primary hover:text-primary"
              >
                <User className="h-4 w-4" strokeWidth={2} />
                <span className="hidden sm:inline">{t("signIn")}</span>
              </Link>
            )}

            {/* Cart Button */}
            <button
              type="button"
              data-cart-target="true"
              onClick={() => setCartDrawerOpen(true)}
              aria-label={t("cart")}
              className={`relative flex h-9 items-center gap-1.5 rounded-full bg-primary px-3.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-primary-hover dark:text-[#18151B] ${
                cartPop ? "animate-cart-pop" : ""
              }`}
            >
              <ShoppingBag className="h-4 w-4" strokeWidth={2} />
              <span className="hidden md:inline">{t("cart")}</span>
              <span
                data-testid="cart-badge-count"
                className="flex h-5 min-w-5 items-center justify-center rounded-full bg-white px-1.5 text-xs font-bold text-primary tabular-nums dark:bg-[#18151B] dark:text-primary"
              >
                {totalQty}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Search Overlay */}
      <AnimatePresence>
        {searchOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-[60] flex items-start justify-center bg-ink/45 px-4 pt-24 backdrop-blur-xs"
            onClick={() => setSearchOpen(false)}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label={t("searchPlaceholder")}
              initial={{ opacity: 0, y: -12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-xl rounded-2xl border border-border bg-surface p-5 shadow-[var(--shadow-float)]"
            >
              <form onSubmit={handleSearchSubmit} className="flex items-center gap-2.5">
                <Search className="h-5 w-5 shrink-0 text-primary" strokeWidth={2} />
                <input
                  type="search"
                  autoFocus
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t("searchPlaceholder")}
                  className="w-full bg-transparent py-2 text-base text-ink placeholder:text-ink-soft focus:outline-none"
                />
                <button
                  type="submit"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-white hover:bg-primary-hover dark:text-[#18151B]"
                  aria-label="Search"
                >
                  <ArrowRight className="h-4 w-4" strokeWidth={2} />
                </button>
                <button
                  type="button"
                  onClick={() => setSearchOpen(false)}
                  aria-label={t("close")}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-border text-ink-muted hover:text-ink"
                >
                  <X className="h-4 w-4" strokeWidth={2} />
                </button>
              </form>
              <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-3.5 text-xs font-medium">
                {["Dâu tây", "Chocolate", "Matcha", "Tiramisu", "Red Velvet", "Xoài"].map(
                  (term) => (
                    <button
                      key={term}
                      type="button"
                      onClick={() => {
                        setSearchOpen(false);
                        router.push(`/shop?q=${encodeURIComponent(term)}`);
                      }}
                      className="rounded-full bg-bg-subtle px-3 py-1.5 text-ink transition-colors hover:bg-primary hover:text-white dark:hover:text-[#18151B]"
                    >
                      {term}
                    </button>
                  )
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] bg-ink/45 backdrop-blur-xs lg:hidden"
            onClick={() => setMobileMenuOpen(false)}
          >
            <motion.aside
              role="dialog"
              aria-modal="true"
              aria-label={t("menu")}
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="flex h-full w-[85vw] max-w-sm flex-col justify-between bg-surface p-5 shadow-2xl"
            >
              <div className="overflow-y-auto">
                <div className="flex items-center justify-between border-b border-border pb-4">
                  <div className="flex items-center gap-2">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-white dark:text-[#18151B]">
                      <CakeSlice className="h-4 w-4" />
                    </span>
                    <span className="font-heading text-base font-extrabold text-ink">
                      {tBrand("name")}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen(false)}
                    aria-label={t("close")}
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-border text-ink"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {/* Mobile quick search */}
                <form
                  onSubmit={handleSearchSubmit}
                  className="mt-4 flex items-center gap-2 rounded-xl border border-border bg-bg px-3 py-2"
                >
                  <Search className="h-4 w-4 text-ink-muted" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={t("searchPlaceholder")}
                    className="w-full bg-transparent text-sm text-ink placeholder:text-ink-soft focus:outline-none"
                  />
                </form>

                {/* Mobile VI/EN + Theme controls */}
                <div className="mt-4 flex items-center justify-between rounded-xl bg-bg-subtle px-3.5 py-2.5">
                  <div className="flex items-center gap-1 rounded-full bg-surface p-0.5 text-xs font-semibold">
                    <button
                      type="button"
                      onClick={() => switchLocale("vi")}
                      className={`rounded-full px-2.5 py-1 ${
                        locale === "vi"
                          ? "bg-primary text-white dark:text-[#18151B]"
                          : "text-ink-muted"
                      }`}
                    >
                      VI
                    </button>
                    <button
                      type="button"
                      onClick={() => switchLocale("en")}
                      className={`rounded-full px-2.5 py-1 ${
                        locale === "en"
                          ? "bg-primary text-white dark:text-[#18151B]"
                          : "text-ink-muted"
                      }`}
                    >
                      EN
                    </button>
                  </div>
                  <ThemeToggle />
                </div>

                <nav className="mt-4 flex flex-col gap-1">
                  {navLinks.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      className="rounded-xl px-3 py-2.5 text-base font-semibold text-ink hover:bg-bg-subtle hover:text-primary"
                    >
                      {item.label}
                    </Link>
                  ))}
                  {session?.user && (
                    <>
                      <div className="my-2 border-t border-border" />
                      <Link
                        href="/account?tab=rewards"
                        className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-base font-semibold text-primary hover:bg-primary-soft"
                      >
                        <Award className="h-4 w-4" />
                        {t("memberPoints")}
                      </Link>
                      <Link
                        href="/account?tab=orders"
                        className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-base font-medium text-ink hover:bg-bg-subtle"
                      >
                        <Package className="h-4 w-4 text-ink-muted" />
                        {t("myOrders")}
                      </Link>
                      {isAdmin && (
                        <Link
                          href="/admin"
                          className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-base font-semibold text-ink hover:bg-bg-subtle"
                        >
                          <ShieldCheck className="h-4 w-4 text-primary" />
                          {t("admin")}
                        </Link>
                      )}
                    </>
                  )}
                </nav>
              </div>

              <div className="border-t border-border pt-4">
                {session?.user ? (
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="flex w-full items-center justify-center gap-2 rounded-full border border-border px-4 py-2.5 text-sm font-semibold text-[var(--danger)]"
                  >
                    <LogOut className="h-4 w-4" />
                    {t("signOut")}
                  </button>
                ) : (
                  <Link
                    href="/auth/signin"
                    className="flex w-full items-center justify-center gap-2 rounded-full bg-primary px-5 py-3 text-sm font-semibold text-white dark:text-[#18151B]"
                  >
                    <User className="h-4 w-4" />
                    <span>{t("signIn")}</span>
                  </Link>
                )}
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
