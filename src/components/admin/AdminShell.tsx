"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { signOut } from "next-auth/react";
import {
  ArrowLeft,
  BarChart3,
  Cake,
  CakeSlice,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  Tag,
  Users,
  X,
} from "lucide-react";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { ThemeToggle } from "@/components/motion/ThemeToggle";
import type { AppLocale } from "@/lib/constants";

export function AdminShell({
  user,
  children,
}: {
  user: { name: string; email: string; role: string };
  children: React.ReactNode;
}) {
  const t = useTranslations("admin");
  const locale = useLocale() as AppLocale;
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Exact 7-module Admin Sidebar (Section 14)
  const navItems = [
    { href: "/admin" as const, label: t("overview"), icon: LayoutDashboard },
    { href: "/admin/products" as const, label: t("products"), icon: Cake },
    { href: "/admin/orders" as const, label: t("orders"), icon: ClipboardList },
    { href: "/admin/customers" as const, label: t("customers"), icon: Users },
    { href: "/admin/promotions" as const, label: t("promotions"), icon: Tag },
    { href: "/admin/reports" as const, label: t("reports"), icon: BarChart3 },
    { href: "/admin/settings" as const, label: t("settings"), icon: Settings },
  ];

  const switchLocale = (next: AppLocale) => {
    if (next === locale) return;
    document.cookie = `NEXT_LOCALE=${next}; path=/; max-age=31536000; SameSite=Lax`;
    router.replace(pathname, { locale: next });
  };

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-surface p-5">
      <div>
        <div className="flex items-center justify-between border-b border-border pb-4">
          <Link href="/admin" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-white dark:text-[#18151B]">
              <CakeSlice className="h-5 w-5" />
            </span>
            <div>
              <p className="font-heading text-sm font-extrabold text-ink">
                MAISON DE CAKE
              </p>
              <p className="text-[11px] font-semibold text-ink-muted">
                Admin Dashboard
              </p>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-border lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="mt-5 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/admin"
                ? pathname === "/admin"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors ${
                  active
                    ? "bg-primary text-white shadow-xs dark:text-[#18151B]"
                    : "text-ink-muted hover:bg-bg-subtle hover:text-ink"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" strokeWidth={2} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="space-y-3 border-t border-border pt-4">
        <div className="flex items-center justify-between">
          <div className="inline-flex rounded-full border border-border bg-bg p-0.5 text-xs font-bold">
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

        <div className="rounded-xl bg-bg p-3 text-xs">
          <p className="truncate font-bold text-ink">{user.name}</p>
          <p className="truncate text-ink-muted">{user.email}</p>
        </div>

        <div className="flex items-center justify-between text-xs font-semibold">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-ink-muted hover:text-primary"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {t("backToStore")}
          </Link>
          <button
            type="button"
            onClick={() => signOut({ callbackUrl: `/${locale}` })}
            aria-label="Sign out"
            className="text-ink-muted hover:text-[var(--danger)]"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-bg text-ink lg:flex">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden w-64 shrink-0 border-r border-border lg:block">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile Topbar */}
      <div className="no-print flex items-center justify-between border-b border-border bg-surface px-4 py-3 lg:hidden">
        <button
          type="button"
          onClick={() => setSidebarOpen(true)}
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-border text-ink"
        >
          <Menu className="h-4 w-4" />
        </button>
        <span className="font-heading text-sm font-extrabold text-ink">
          MAISON DE CAKE · Admin
        </span>
        <ThemeToggle />
      </div>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div
          className="no-print fixed inset-0 z-50 bg-ink/45 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        >
          <div
            className="h-full w-64 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
        <div className="mx-auto max-w-[1200px]">{children}</div>
      </div>
    </div>
  );
}
