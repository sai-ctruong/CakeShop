"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";

export default function ForgotPasswordPage() {
  const t = useTranslations("auth");
  const locale = useLocale();
  const [email, setEmail] = useState("");
  const [doneMsg, setDoneMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const res = await fetch("/api/auth/forgot-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, locale }),
    });
    const data = await res.json().catch(() => ({}));
    setLoading(false);
    if (!res.ok) {
      setError(data.error || "Request failed");
      return;
    }
    setDoneMsg(data.message);
  };

  return (
    <div className="mx-auto max-w-md px-4 py-20">
      <div className="bg-surface p-8 sm:p-10">
        <h1 className="font-editorial text-4xl text-ink">
          {t("forgotPasswordTitle")}
        </h1>

        {doneMsg ? (
          <div className="mt-6 bg-secondary-soft p-5 text-sm text-secondary-strong">
            <p>{doneMsg}</p>
            <Link
              href="/auth/signin"
              className="mt-4 inline-block text-xs font-medium underline"
            >
              {t("signInBtn")}
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            <div>
              <label htmlFor="forgot-email" className="text-xs font-medium text-ink">
                {t("email")}
              </label>
              <input
                id="forgot-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1.5 w-full border border-border bg-bg px-3.5 py-2.5 text-sm text-ink focus:border-accent-strong focus:outline-none"
              />
            </div>

            {error && <p className="text-xs text-[var(--danger)]">{error}</p>}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-full bg-ink py-3 text-sm font-medium text-bg hover:bg-accent-strong disabled:opacity-50"
            >
              {t("sendResetLink")}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
