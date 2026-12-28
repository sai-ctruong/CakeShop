"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { CheckCircle2 } from "lucide-react";
import { Link } from "@/i18n/navigation";

export default function SignUpPage() {
  const t = useTranslations("auth");
  const locale = useLocale();
  const isVi = locale === "vi";

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password.length < 8) {
      setError(
        isVi
          ? "Mật khẩu cần tối thiểu 8 ký tự."
          : "Password must be at least 8 characters."
      );
      return;
    }
    if (password !== confirmPassword) {
      setError(
        isVi ? "Mật khẩu xác nhận không khớp." : "Passwords do not match."
      );
      return;
    }

    setLoading(true);
    const res = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        email,
        phone,
        password,
        locale,
      }),
    });
    const data = await res.json().catch(() => ({}));
    setLoading(false);

    if (!res.ok) {
      setError(data.error || "Registration failed.");
      return;
    }

    setSuccessMsg(data.message);
  };

  return (
    <div className="mx-auto max-w-md px-4 py-14 sm:py-18">
      <div className="rounded-3xl border border-border bg-surface p-8 shadow-[var(--shadow-card)] sm:p-10">
        <h1 className="font-heading text-3xl font-extrabold text-ink">{t("signUpTitle")}</h1>
        <p className="mt-2 text-sm text-ink-muted">{t("signUpSubtitle")}</p>

        {successMsg ? (
          <div className="mt-7 rounded-2xl bg-primary-soft p-5 text-primary">
            <CheckCircle2 className="h-6 w-6" strokeWidth={2} />
            <p className="mt-3 text-sm font-semibold">{successMsg}</p>
            <Link
              href="/auth/signin"
              className="mt-5 inline-block rounded-full bg-primary px-6 py-2.5 text-xs font-bold text-white dark:text-[#18151B]"
            >
              {t("signInBtn")}
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-7 space-y-4">
            <div>
              <label htmlFor="signup-name" className="text-xs font-medium text-ink">
                {t("name")}
              </label>
              <input
                id="signup-name"
                type="text"
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1.5 w-full border border-border bg-bg px-3.5 py-2.5 text-sm text-ink focus:border-accent-strong focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="signup-email" className="text-xs font-medium text-ink">
                {t("email")}
              </label>
              <input
                id="signup-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1.5 w-full border border-border bg-bg px-3.5 py-2.5 text-sm text-ink focus:border-accent-strong focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="signup-phone" className="text-xs font-medium text-ink">
                {t("phone")}
              </label>
              <input
                id="signup-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="mt-1.5 w-full border border-border bg-bg px-3.5 py-2.5 text-sm text-ink focus:border-accent-strong focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="signup-password" className="text-xs font-medium text-ink">
                {t("password")}
              </label>
              <input
                id="signup-password"
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1.5 w-full border border-border bg-bg px-3.5 py-2.5 text-sm text-ink focus:border-accent-strong focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="signup-confirm" className="text-xs font-medium text-ink">
                {t("confirmPassword")}
              </label>
              <input
                id="signup-confirm"
                type="password"
                required
                minLength={8}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="mt-1.5 w-full border border-border bg-bg px-3.5 py-2.5 text-sm text-ink focus:border-accent-strong focus:outline-none"
              />
            </div>

            {error && (
              <p role="alert" className="text-xs font-medium text-[var(--danger)]">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-full bg-primary py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-primary-hover disabled:opacity-50 dark:text-[#18151B]"
            >
              {loading ? "..." : t("signUpBtn")}
            </button>
          </form>
        )}

        <p className="mt-6 text-center text-xs text-ink-muted">
          {t("hasAccount")}{" "}
          <Link
            href="/auth/signin"
            className="font-medium text-ink underline underline-offset-4 hover:text-accent-strong"
          >
            {t("signInBtn")}
          </Link>
        </p>
      </div>
    </div>
  );
}
