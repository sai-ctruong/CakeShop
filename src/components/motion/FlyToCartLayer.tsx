"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useUiStore } from "@/store/ui-store";

export function FlyToCartLayer() {
  const particles = useUiStore((s) => s.flyParticles);
  const removeFlyParticle = useUiStore((s) => s.removeFlyParticle);
  const [target, setTarget] = useState({ x: 0, y: 0 });

  useEffect(() => {
    if (particles.length === 0) return;
    const bagEl = document.querySelector<HTMLElement>("[data-cart-target='true']");
    if (bagEl) {
      const rect = bagEl.getBoundingClientRect();
      setTarget({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 });
    } else {
      setTarget({ x: window.innerWidth - 48, y: 32 });
    }
  }, [particles]);

  return (
    <div aria-hidden="true" className="no-print pointer-events-none fixed inset-0 z-[80]">
      <AnimatePresence>
        {particles.map((p) => (
          <motion.img
            key={p.id}
            src={p.imageUrl}
            alt=""
            initial={{
              x: p.fromX - 28,
              y: p.fromY - 28,
              scale: 1,
              opacity: 0.95,
              borderRadius: "4px",
            }}
            animate={{
              x: target.x - 14,
              y: target.y - 14,
              scale: 0.32,
              opacity: 0.25,
              borderRadius: "999px",
            }}
            exit={{ opacity: 0, scale: 0.1 }}
            transition={{ duration: 0.56, ease: [0.22, 1, 0.36, 1] }}
            onAnimationComplete={() => removeFlyParticle(p.id)}
            className="fixed left-0 top-0 h-14 w-14 object-cover shadow-md ring-2 ring-accent"
          />
        ))}
      </AnimatePresence>
    </div>
  );
}
