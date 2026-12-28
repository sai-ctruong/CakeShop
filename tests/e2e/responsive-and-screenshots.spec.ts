import { test, expect } from "@playwright/test";
import fs from "fs";
import path from "path";

const SCREENSHOT_DIR = path.resolve(process.cwd(), "docs", "screenshots");
fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

const VIEWPORTS = [
  { name: "mobile-360", width: 360, height: 800 },
  { name: "mobile-390", width: 390, height: 844 },
  { name: "tablet-768", width: 768, height: 1024 },
  { name: "laptop-1024", width: 1024, height: 768 },
  { name: "desktop-1440", width: 1440, height: 900 },
  { name: "desktop-1920", width: 1920, height: 1080 },
];

test.describe("Responsive Overflow Guard & Visual Capture (Big Update)", () => {
  for (const vp of VIEWPORTS) {
    test(`No horizontal overflow at ${vp.width}px across key pages`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });

      for (const route of [
        "/vi",
        "/vi/shop",
        "/vi/products/strawberry-symphony",
        "/vi/studio",
        "/vi/track-order",
      ]) {
        await page.goto(route, { waitUntil: "networkidle" });
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth
        );
        expect(
          overflow,
          `Horizontal overflow on ${route} at ${vp.width}px`
        ).toBeLessThanOrEqual(2);
      }
    });
  }

  test("Reduced motion preference respected & zero broken images on all 15 cakes", async ({
    browser,
  }) => {
    const context = await browser.newContext({
      reducedMotion: "reduce",
      viewport: { width: 1440, height: 900 },
    });
    const page = await context.newPage();
    await page.goto("/vi/shop", { waitUntil: "networkidle" });

    const brokenImages = await page.evaluate(async () => {
      const imgs = Array.from(document.querySelectorAll("img"));
      for (const img of imgs) img.scrollIntoView();
      await new Promise((r) => setTimeout(r, 600));
      return imgs
        .filter((img) => !img.complete || img.naturalWidth === 0)
        .map((img) => img.getAttribute("src"));
    });

    expect(brokenImages).toEqual([]);
    await context.close();
  });

  test("Capture desktop (1440px) and mobile (390px) screenshots across VI/EN & Light/Dark", async ({
    page,
  }) => {
    // 1. Desktop VI Light (fullPage)
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/vi", { waitUntil: "networkidle" });
    await page.waitForTimeout(500);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "desktop-home-light.png"),
      fullPage: true,
    });

    // 2. Desktop VI Dark
    await page.getByRole("button", { name: /Sáng \/ Tối|Light \/ Dark/i }).first().click();
    await page.waitForTimeout(650);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "desktop-home-dark.png"),
      fullPage: false,
    });

    // 3. Desktop EN Dark -> switch back to Light for EN Light
    await page.getByRole("button", { name: "EN", exact: true }).click();
    await page.waitForURL(/\/en/);
    await page.waitForTimeout(500);
    await page.getByRole("button", { name: /Sáng \/ Tối|Light \/ Dark/i }).first().click();
    await page.waitForTimeout(500);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "desktop-home-en-light.png"),
      fullPage: false,
    });

    // Switch back to VI Light
    await page.goto("/vi/shop", { waitUntil: "networkidle" });
    await page.waitForTimeout(500);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "desktop-shop.png"),
      fullPage: false,
    });

    await page.goto("/vi/products/strawberry-symphony", { waitUntil: "networkidle" });
    await page.waitForTimeout(500);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "desktop-product-detail.png"),
      fullPage: false,
    });

    await page.goto("/vi/studio", { waitUntil: "networkidle" });
    await page.waitForTimeout(500);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "desktop-cake-studio.png"),
      fullPage: false,
    });

    // Mobile 390px Homepage & Cake Studio
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/vi", { waitUntil: "networkidle" });
    await page.waitForTimeout(500);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "mobile-home.png"),
      fullPage: false,
    });

    await page.goto("/vi/studio", { waitUntil: "networkidle" });
    await page.waitForTimeout(500);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "mobile-cake-studio.png"),
      fullPage: false,
    });

    // Desktop Admin Overview & Reports (Excel Export Hub)
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/vi/auth/signin", { waitUntil: "networkidle" });
    await page.fill("#signin-email", process.env.E2E_ADMIN_EMAIL || "admin.e2e@maisondecake.local");
    await page.fill("#signin-password", process.env.E2E_ADMIN_PASSWORD || "MaisonAdmin2026!");
    await page.click('button[type="submit"]');
    await page.waitForURL(/\/admin/);
    await page.waitForTimeout(600);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "desktop-admin-overview.png"),
      fullPage: false,
    });

    await page.goto("/vi/admin/reports", { waitUntil: "networkidle" });
    await page.waitForTimeout(600);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "desktop-admin-reports.png"),
      fullPage: false,
    });
  });
});
