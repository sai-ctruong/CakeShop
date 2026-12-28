"use client";

import { Suspense, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { Link } from "@/i18n/navigation";

function ResetPasswordInner() {
  const t = useTranslations("auth");
  const locale = useLocale();
  const isVi = locale === "vi";
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!token) {
      setError(isVi ? "Liên kết đặt lại không hợp lệ." : "Missing reset token.");
      return;
    }
    if (password.length < 8 || password !== confirm) {
      setError(
        isVi
          ? "Mật khẩu mới cần ít nhất 8 ký tự và khớp nhau."
          : "New passwords must match and be at least 8 characters."
      );
      return;
    }

    setLoading(true);
    const res = await fetch("/api/auth/reset-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, password }),
    });
    const data = await res.json().catch(() => ({}));
    setLoading(false);

    if (!res.ok) {
      setError(data.error || "Reset failed.");
      return;
    }
    setDone(true);
  };

  return (
    <div className="mx-auto max-w-md px-4 py-20">
      <div className="bg-surface p-8 sm:p-10">
        <h1 className="font-editorial text-4xl text-ink">
          {t("resetPasswordTitle")}
        </h1>

        {done ? (
          <div className="mt-6 bg-secondary-soft p-5 text-sm text-secondary-strong">
            <p>
              {isVi
                ? "Mật khẩu đã được cập nhật thành công."
                : "Your password has been updated."}
            </p>
            <Link
              href="/auth/signin"
              className="mt-4 inline-block rounded-full bg-ink px-6 py-2.5 text-xs font-medium text-bg"
            >
              {t("signInBtn")}
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="text-xs font-medium text-ink">
                {t("password")}
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1.5 w-full border border-border bg-bg px-3.5 py-2.5 text-sm text-ink focus:border-accent-strong focus:outline-none"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-ink">
                {t("confirmPassword")}
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                className="mt-1.5 w-full border border-border bg-bg px-3.5 py-2.5 text-sm text-ink focus:border-accent-strong focus:outline-none"
              />
            </div>

            {error && <p className="text-xs text-[var(--danger)]">{error}</p>}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-full bg-ink py-3 text-sm font-medium text-bg hover:bg-accent-strong disabled:opacity-50"
            >
              {t("resetPasswordTitle")}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-md px-4 py-20" />}>
      <ResetPasswordInner />
    </Suspense>
  );
}
