"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";

/**
 * Smooth count-up animation for Maison Rewards points balance.
 * Respects prefers-reduced-motion automatically.
 */
export function AnimatedPointsNumber({
  value,
  className,
}: {
  value: number;
  className?: string;
}) {
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      setDisplay(value);
      return;
    }

    const startVal = 0;
    const targetVal = Math.max(0, Math.floor(value));
    if (targetVal === 0) {
      setDisplay(0);
      return;
    }

    const durationMs = 750;
    const startTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(startVal + (targetVal - startVal) * eased));
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [value]);

  return <span className={className}>{display.toLocaleString("vi-VN")}</span>;
}

/**
 * Animated tier progress bar for Member -> Silver -> Gold.
 */
export function TierProgressBar({
  percent,
  tier,
}: {
  percent: number;
  tier: "MEMBER" | "SILVER" | "GOLD";
}) {
  const safePercent = Math.max(0, Math.min(100, percent));
  const barColor =
    tier === "GOLD"
      ? "bg-amber-400"
      : tier === "SILVER"
      ? "bg-slate-400 dark:bg-slate-300"
      : "bg-primary";

  return (
    <div className="h-3 w-full overflow-hidden rounded-full bg-bg-subtle">
      <motion.div
        initial={{ width: 0 }}
        animate={{ width: `${safePercent}%` }}
        transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
        className={`h-full rounded-full ${barColor}`}
      />
    </div>
  );
}

const CONFETTI_PIECES = [
  { x: -120, y: -90, color: "#D94B75", rotate: 45, delay: 0 },
  { x: -85, y: -125, color: "#F8D995", rotate: 120, delay: 0.04 },
  { x: -45, y: -105, color: "#F5B8C8", rotate: -60, delay: 0.08 },
  { x: -10, y: -135, color: "#D94B75", rotate: 90, delay: 0.02 },
  { x: 25, y: -115, color: "#F8D995", rotate: -45, delay: 0.06 },
  { x: 65, y: -130, color: "#F5B8C8", rotate: 140, delay: 0.03 },
  { x: 105, y: -95, color: "#D94B75", rotate: -90, delay: 0.07 },
  { x: 130, y: -75, color: "#F8D995", rotate: 60, delay: 0.05 },
  { x: -100, y: -60, color: "#F5B8C8", rotate: 110, delay: 0.1 },
  { x: 85, y: -65, color: "#D94B75", rotate: -120, delay: 0.09 },
];

/**
 * Lightweight confetti burst triggered when a customer reaches Silver or Gold tier.
 * Automatically disabled under prefers-reduced-motion.
 */
export function TierUpgradeConfetti({ active }: { active: boolean }) {
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (!active || typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setShow(true);
    const timer = window.setTimeout(() => setShow(false), 1800);
    return () => window.clearTimeout(timer);
  }, [active]);

  if (!show) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 top-1/2 z-20 flex justify-center overflow-visible"
    >
      {CONFETTI_PIECES.map((p, idx) => (
        <motion.span
          key={idx}
          initial={{ x: 0, y: 0, opacity: 1, scale: 0.6, rotate: 0 }}
          animate={{
            x: p.x,
            y: [p.y, p.y + 85],
            opacity: [1, 1, 0],
            scale: [0.8, 1.1, 0.7],
            rotate: p.rotate,
          }}
          transition={{ duration: 1.4, delay: p.delay, ease: "easeOut" }}
          style={{ backgroundColor: p.color }}
          className="absolute h-2.5 w-2.5 rounded-sm"
        />
      ))}
    </div>
  );
}
