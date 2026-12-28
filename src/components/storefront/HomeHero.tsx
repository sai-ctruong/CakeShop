"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { AnimatePresence, motion, useMotionValue, useSpring } from "framer-motion";
import {
  ArrowRight,
  Award,
  CakeSlice,
  ChevronLeft,
  ChevronRight,
  Palette,
} from "lucide-react";
import { Link } from "@/i18n/navigation";

interface HeroSlide {
  id: string;
  badge: string;
  title: string;
  subtitle: string;
  image: string;
  imageAlt: string;
  primaryHref: "/shop" | "/studio" | "/account";
  accentBg: string;
}

export function HomeHero() {
  const t = useTranslations("home");
  const [activeIdx, setActiveIdx] = useState(0);
  const [paused, setPaused] = useState(false);

  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const imgX = useSpring(mouseX, { stiffness: 90, damping: 22 });
  const imgY = useSpring(mouseY, { stiffness: 90, damping: 22 });

  const slides: HeroSlide[] = [
    {
      id: "birthday",
      badge: t("heroSlides.slide1Badge"),
      title: t("heroSlides.slide1Title"),
      subtitle: t("heroSlides.slide1Subtitle"),
      image: "/images/cakes/strawberry-symphony.jpg",
      imageAlt: "Bánh kem dâu tây tươi Maison de Cake",
      primaryHref: "/shop",
      accentBg: "bg-primary-soft",
    },
    {
      id: "studio",
      badge: t("heroSlides.slide2Badge"),
      title: t("heroSlides.slide2Title"),
      subtitle: t("heroSlides.slide2Subtitle"),
      image: "/images/brand/hero-patisserie.jpg",
      imageAlt: "Thiết kế bánh kem theo yêu cầu tại Cake Studio",
      primaryHref: "/studio",
      accentBg: "bg-secondary-soft",
    },
    {
      id: "rewards",
      badge: t("heroSlides.slide3Badge"),
      title: t("heroSlides.slide3Title"),
      subtitle: t("heroSlides.slide3Subtitle"),
      image: "/images/cakes/mango-sunshine.jpg",
      imageAlt: "Ưu đãi tích điểm thành viên Maison Rewards",
      primaryHref: "/shop",
      accentBg: "bg-gold-soft",
    },
  ];

  useEffect(() => {
    if (paused) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % slides.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [paused, slides.length]);

  const handleMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const rx = (e.clientX - rect.left) / rect.width - 0.5;
    const ry = (e.clientY - rect.top) / rect.height - 0.5;
    mouseX.set(rx * -14);
    mouseY.set(ry * -10);
  };

  const slide = slides[activeIdx];

  return (
    <section
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => {
        setPaused(false);
        mouseX.set(0);
        mouseY.set(0);
      }}
      className="relative overflow-hidden bg-bg pt-5 pb-10 sm:pt-7 sm:pb-12"
    >
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
        <div className="relative overflow-hidden rounded-3xl border border-border bg-surface shadow-[var(--shadow-card)]">
          <div className="grid items-center gap-6 p-6 sm:p-8 lg:grid-cols-12 lg:gap-10 lg:p-12">
            {/* Text Column */}
            <div className="lg:col-span-6">
              <AnimatePresence mode="wait">
                <motion.div
                  key={slide.id}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
                >
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold text-primary ${slide.accentBg}`}
                  >
                    {slide.id === "rewards" ? (
                      <Award className="h-3.5 w-3.5" />
                    ) : slide.id === "studio" ? (
                      <Palette className="h-3.5 w-3.5" />
                    ) : (
                      <CakeSlice className="h-3.5 w-3.5" />
                    )}
                    {slide.badge}
                  </span>

                  <h1 className="mt-4 font-heading text-3xl font-extrabold leading-[1.16] tracking-tight text-ink sm:text-4xl lg:text-[46px]">
                    {slide.title}
                  </h1>

                  <p className="mt-3.5 line-clamp-2 max-w-xl text-[15px] leading-relaxed text-ink-muted sm:text-base">
                    {slide.subtitle}
                  </p>
                </motion.div>
              </AnimatePresence>

              {/* Two Clear Main CTA Buttons */}
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link
                  href="/shop"
                  className="inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3.5 text-[15px] font-bold text-white shadow-sm transition-all hover:bg-primary-hover active:scale-98 dark:text-[#18151B]"
                >
                  <span>{t("heroPrimaryCta")}</span>
                  <ArrowRight className="h-4 w-4" strokeWidth={2.2} />
                </Link>
                <Link
                  href="/studio"
                  className="inline-flex items-center gap-2 rounded-full border-2 border-secondary bg-surface px-6 py-3 text-[15px] font-bold text-ink transition-colors hover:border-primary hover:bg-primary-soft hover:text-primary"
                >
                  <Palette className="h-4 w-4 text-primary" />
                  <span>{t("heroSecondaryCta")}</span>
                </Link>
              </div>

              {/* Carousel Controls */}
              <div className="mt-7 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() =>
                    setActiveIdx((prev) => (prev - 1 + slides.length) % slides.length)
                  }
                  aria-label="Previous banner"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-border bg-bg text-ink transition-colors hover:border-primary hover:text-primary"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <div className="flex items-center gap-2">
                  {slides.map((s, idx) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setActiveIdx(idx)}
                      aria-label={`Slide ${idx + 1}`}
                      className={`h-2.5 rounded-full transition-all ${
                        idx === activeIdx
                          ? "w-7 bg-primary"
                          : "w-2.5 bg-secondary/70 hover:bg-primary/60"
                      }`}
                    />
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setActiveIdx((prev) => (prev + 1) % slides.length)}
                  aria-label="Next banner"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-border bg-bg text-ink transition-colors hover:border-primary hover:text-primary"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Visual Column with gentle parallax */}
            <div className="lg:col-span-6">
              <div className="relative overflow-hidden rounded-2xl bg-bg-subtle aspect-[4/3] sm:aspect-[16/11]">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={slide.id}
                    style={{ x: imgX, y: imgY }}
                    initial={{ opacity: 0, scale: 1.04 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.98 }}
                    transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
                    className="h-full w-full"
                  >
                    <img
                      src={slide.image}
                      alt={slide.imageAlt}
                      className="cake-photo h-full w-full object-cover"
                    />
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
