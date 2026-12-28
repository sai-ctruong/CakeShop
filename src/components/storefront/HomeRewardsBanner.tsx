"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { useSession } from "next-auth/react";
import { ArrowRight, Award, Gift, Star, TrendingUp } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { AnimatedPointsNumber } from "@/components/rewards/RewardsComponents";

export function HomeRewardsBanner() {
  const t = useTranslations("home");
  const { data: session } = useSession();
  const [points, setPoints] = useState<number | null>(null);
  const [tier, setTier] = useState<string | null>(null);

  useEffect(() => {
    if (!session?.user) {
      setPoints(null);
      setTier(null);
      return;
    }
    fetch("/api/account/loyalty")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.account) {
          setPoints(data.account.pointsBalance);
          setTier(data.account.tier);
        }
      })
      .catch(() => {});
  }, [session?.user]);

  return (
    <section className="py-10 sm:py-12">
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
        <div className="rounded-3xl border border-border bg-surface p-6 shadow-[var(--shadow-card)] sm:p-10">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-gold-soft px-3.5 py-1.5 text-xs font-bold text-gold-ink">
                <Award className="h-3.5 w-3.5" />
                {t("rewardsBadge")}
              </span>
              <h2 className="mt-3 font-heading text-2xl font-extrabold text-ink sm:text-3xl">
                {t("rewardsTitle")}
              </h2>
              <p className="mt-2 text-[15px] text-ink-muted sm:text-base">
                {t("rewardsSubtitle")}
              </p>
            </div>

            <div className="shrink-0">
              {session?.user ? (
                <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center">
                  {points !== null && (
                    <div className="rounded-2xl border border-border bg-primary-soft px-4 py-2.5">
                      <p className="text-xs font-semibold text-ink-muted">
                        {tier || "MEMBER"}
                      </p>
                      <p className="text-xl font-extrabold text-primary tabular-nums">
                        <AnimatedPointsNumber value={points} /> pts
                      </p>
                    </div>
                  )}
                  <Link
                    href="/account?tab=rewards"
                    className="inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3.5 text-[15px] font-bold text-white shadow-sm transition-colors hover:bg-primary-hover dark:text-[#18151B]"
                  >
                    <span>{t("rewardsViewCta")}</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              ) : (
                <Link
                  href="/auth/signup"
                  className="inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3.5 text-[15px] font-bold text-white shadow-sm transition-colors hover:bg-primary-hover dark:text-[#18151B]"
                >
                  <span>{t("rewardsJoinCta")}</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              )}
            </div>
          </div>

          <div className="mt-7 grid gap-4 md:grid-cols-3">
            <div className="rounded-2xl border border-border bg-bg p-5">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-primary-soft text-primary">
                <Star className="h-5 w-5" />
              </span>
              <h3 className="mt-3 font-heading text-base font-bold text-ink">
                {t("rewardsBenefit1Title")}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
                {t("rewardsBenefit1Desc")}
              </p>
            </div>

            <div className="rounded-2xl border border-border bg-bg p-5">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-gold-soft text-gold-ink">
                <Gift className="h-5 w-5" />
              </span>
              <h3 className="mt-3 font-heading text-base font-bold text-ink">
                {t("rewardsBenefit2Title")}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
                {t("rewardsBenefit2Desc")}
              </p>
            </div>

            <div className="rounded-2xl border border-border bg-bg p-5">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-secondary-soft text-secondary-strong">
                <TrendingUp className="h-5 w-5" />
              </span>
              <h3 className="mt-3 font-heading text-base font-bold text-ink">
                {t("rewardsBenefit3Title")}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
                {t("rewardsBenefit3Desc")}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
