"use client";

import { Suspense, useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, XCircle } from "lucide-react";
import { Link } from "@/i18n/navigation";

function VerifyEmailInner() {
  const t = useTranslations("auth");
  const locale = useLocale();
  const isVi = locale === "vi";
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";
  const email = searchParams.get("email") || "";

  const [state, setState] = useState<"verifying" | "success" | "error">(
    "verifying"
  );
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (!token || !email) {
      setState("error");
      setErrorMsg(
        isVi
          ? "Liên kết xác minh bị thiếu thông tin."
          : "Verification link is missing required parameters."
      );
      return;
    }

    fetch("/api/auth/verify-email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, email }),
    })
      .then(async (r) => {
        if (r.ok) {
          setState("success");
        } else {
          const data = await r.json().catch(() => ({}));
          setState("error");
          setErrorMsg(data.error || "Verification failed.");
        }
      })
      .catch(() => {
        setState("error");
        setErrorMsg("Network error.");
      });
  }, [token, email, isVi]);

  return (
    <div className="mx-auto max-w-md px-4 py-20 text-center">
      <div className="bg-surface p-10">
        <h1 className="font-editorial text-3xl text-ink">
          {t("verifyEmailTitle")}
        </h1>

        {state === "verifying" && (
          <p className="mt-4 text-sm text-ink-muted">
            {isVi ? "Đang xác minh liên kết..." : "Verifying your email..."}
          </p>
        )}

        {state === "success" && (
          <div className="mt-6">
            <CheckCircle2
              className="mx-auto h-8 w-8 text-secondary-strong"
              strokeWidth={1.5}
            />
            <p className="mt-3 text-sm text-ink">
              {isVi
                ? "Email của bạn đã được xác minh thành công!"
                : "Your email address has been verified!"}
            </p>
            <Link
              href="/auth/signin"
              className="mt-6 inline-block rounded-full bg-ink px-7 py-3 text-sm font-medium text-bg hover:bg-accent-strong"
            >
              {t("signInBtn")}
            </Link>
          </div>
        )}

        {state === "error" && (
          <div className="mt-6">
            <XCircle
              className="mx-auto h-8 w-8 text-[var(--danger)]"
              strokeWidth={1.5}
            />
            <p className="mt-3 text-sm text-[var(--danger)]">{errorMsg}</p>
            <Link
              href="/auth/signin"
              className="mt-6 inline-block rounded-full border border-ink px-6 py-2.5 text-xs font-medium text-ink"
            >
              {t("signInBtn")}
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-md px-4 py-20" />}>
      <VerifyEmailInner />
    </Suspense>
  );
}
