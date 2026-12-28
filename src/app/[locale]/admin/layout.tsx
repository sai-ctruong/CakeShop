import { redirect } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { getCurrentActor } from "@/lib/auth-guards";
import { AdminShell } from "@/components/admin/AdminShell";
import { Link } from "@/i18n/navigation";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const actor = await getCurrentActor();

  if (!actor) {
    redirect(`/${locale}/auth/signin?next=/admin`);
  }

  // Strict 2-role model: ADMIN only
  if (actor.role !== "ADMIN") {
    return (
      <div className="mx-auto max-w-lg px-4 py-24 text-center">
        <div className="rounded-3xl border border-border bg-surface p-10 shadow-[var(--shadow-card)]">
          <h1 className="font-heading text-3xl font-extrabold text-ink">
            403 — Forbidden
          </h1>
          <p className="mt-3 text-sm text-ink-muted">
            {locale === "vi"
              ? "Tài khoản khách hàng không có quyền truy cập khu vực quản trị."
              : "Customer accounts do not have permission to access the admin area."}
          </p>
          <Link
            href="/"
            className="mt-6 inline-block rounded-full bg-primary px-6 py-2.5 text-sm font-bold text-white dark:text-[#18151B]"
          >
            {locale === "vi" ? "Quay lại cửa hàng" : "Return to Storefront"}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <AdminShell
      user={{
        name: actor.name,
        email: actor.email,
        role: actor.role,
      }}
    >
      {children}
    </AdminShell>
  );
}
