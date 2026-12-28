"use client";

import { useEffect } from "react";
import { SessionProvider } from "next-auth/react";
import { ThemeProvider } from "next-themes";
import { MotionConfig } from "framer-motion";
import { useUiStore } from "@/store/ui-store";

function StoreBootstrap() {
  const fetchCart = useUiStore((s) => s.fetchCart);
  const fetchWishlist = useUiStore((s) => s.fetchWishlist);
  const hydrateRecentlyViewed = useUiStore((s) => s.hydrateRecentlyViewed);

  useEffect(() => {
    fetchCart();
    fetchWishlist();
    hydrateRecentlyViewed();
  }, [fetchCart, fetchWishlist, hydrateRecentlyViewed]);

  return null;
}

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <ThemeProvider
        attribute="class"
        defaultTheme="light"
        enableSystem={false}
        storageKey="maison-de-cake-theme"
      >
        <MotionConfig reducedMotion="user">
          <StoreBootstrap />
          {children}
        </MotionConfig>
      </ThemeProvider>
    </SessionProvider>
  );
}
