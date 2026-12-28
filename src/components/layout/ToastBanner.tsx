"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useUiStore } from "@/store/ui-store";

export function ToastBanner() {
  const toastMessage = useUiStore((s) => s.toastMessage);
  return (
    <div
      aria-live="polite"
      className="no-print pointer-events-none fixed bottom-6 left-1/2 z-[90] -translate-x-1/2 px-4"
    >
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.25 }}
            className="pointer-events-auto rounded-full bg-ink px-5 py-3 text-sm text-bg shadow-lg"
          >
            {toastMessage}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
