"use client";

import { Suspense, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { signIn, getSession } from "next-auth/react";
import { useSearchParams } from "next/navigation";
import { Link, useRouter } from "@/i18n/navigation";
import { useUiStore } from "@/store/ui-store";

function SignInForm() {
  const t = useTranslations("auth");
  const locale = useLocale();
  const router = useRouter();
  const searchParams = useSearchParams();
  const fetchCart = useUiStore((s) => s.fetchCart);
  const fetchWishlist = useUiStore((s) => s.fetchWishlist);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const res = await signIn("credentials", {
      email: email.trim().toLowerCase(),
      password,
      redirect: false,
    });

    if (res?.error) {
      setLoading(false);
      setError(t("invalidCredentials"));
      return;
    }

    // Trigger deterministic guest-to-user cart merge & wishlist hydration
    await Promise.all([fetchCart(), fetchWishlist()]);
    const session = await getSession();
    setLoading(false);

    const next = searchParams.get("next");
    if (next && next.startsWith("/") && !next.startsWith("//")) {
      router.push(next as "/account");
      return;
    }

    if (session?.user?.role === "ADMIN") {
      router.push("/admin");
    } else {
      router.push("/account");
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-14 sm:py-20">
      <div className="rounded-3xl border border-border bg-surface p-8 shadow-[var(--shadow-card)] sm:p-10">
        <h1 className="font-heading text-3xl font-extrabold text-ink">{t("signInTitle")}</h1>
        <p className="mt-2 text-sm text-ink-muted">{t("signInSubtitle")}</p>

        <form onSubmit={handleSubmit} className="mt-7 space-y-5">
          <div>
            <label htmlFor="signin-email" className="text-xs font-bold text-ink">
              {t("email")}
            </label>
            <input
              id="signin-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-border bg-bg px-3.5 py-2.5 text-sm text-ink focus:border-primary focus:outline-none"
            />
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label
                htmlFor="signin-password"
                className="text-xs font-bold text-ink"
              >
                {t("password")}
              </label>
              <Link
                href="/auth/forgot-password"
                className="text-xs font-semibold text-primary hover:underline"
              >
                {t("forgotPassword")}
              </Link>
            </div>
            <input
              id="signin-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-border bg-bg px-3.5 py-2.5 text-sm text-ink focus:border-primary focus:outline-none"
            />
          </div>

          {error && (
            <p role="alert" className="text-xs font-semibold text-[var(--danger)]">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-full bg-primary py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-primary-hover disabled:opacity-50 dark:text-[#18151B]"
          >
            {loading ? (locale === "vi" ? "Đang xử lý..." : "Signing in...") : t("signInBtn")}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-ink-muted">
          {t("noAccount")}{" "}
          <Link
            href="/auth/signup"
            className="font-bold text-primary underline underline-offset-4 hover:text-primary-hover"
          >
            {t("signUpBtn")}
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function SignInPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-md px-4 py-20" />}>
      <SignInForm />
    </Suspense>
  );
}
