import { test, expect } from "@playwright/test";
import fs from "fs";
import path from "path";

const DEV_MAIL_DIR = path.resolve(process.cwd(), ".dev-mail");
const ADMIN_EMAIL = process.env.E2E_ADMIN_EMAIL || "admin.e2e@maisondecake.local";
const ADMIN_PASSWORD = process.env.E2E_ADMIN_PASSWORD || "MaisonAdmin2026!";

async function waitForCapturedEmail(
  recipient: string,
  keywordRegex: RegExp,
  timeoutMs = 15000
): Promise<{ subject: string; raw: string }> {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (fs.existsSync(DEV_MAIL_DIR)) {
      const files = fs
        .readdirSync(DEV_MAIL_DIR)
        .filter((f) => f.endsWith(".json"))
        .sort()
        .reverse();
      for (const file of files) {
        try {
          const parsed = JSON.parse(
            fs.readFileSync(path.join(DEV_MAIL_DIR, file), "utf8")
          ) as { to?: string[]; subject?: string; raw?: string };
          const toMatch = (parsed.to ?? []).some((t) =>
            t.toLowerCase().includes(recipient.toLowerCase())
          );
          if (toMatch && keywordRegex.test(parsed.raw ?? "")) {
            return { subject: parsed.subject ?? "", raw: parsed.raw ?? "" };
          }
        } catch {
          // ignore mid-write
        }
      }
    }
    await new Promise((r) => setTimeout(r, 350));
  }
  throw new Error(`Timed out waiting for email to ${recipient} matching ${keywordRegex}`);
}

test.describe("MAISON DE CAKE — Big Update Full End-to-End Business Journey", () => {
  test("Register → verify → RBAC → Shop & 4-Step Studio → Checkout COD → Admin confirm & pay → Maison Rewards earn & redeem → Excel (.xlsx) & Print Slip → 4 theme/locale combos", async ({
    page,
    context,
  }) => {
    const uniqueId = Date.now();
    const customerEmail = `student.${uniqueId}@maisondecake.local`;
    const customerPassword = "SweetPassword2026!";

    // 1. Customer Registration
    await page.goto("/auth/signup");
    await page.fill("#signup-name", "Minh Anh Tran");
    await page.fill("#signup-email", customerEmail);
    await page.fill("#signup-phone", "0909888777");
    await page.fill("#signup-password", customerPassword);
    await page.fill("#signup-confirm", customerPassword);
    await page.click('button[type="submit"]');
    await expect(page.getByText(/xác minh|verify/i).first()).toBeVisible({
      timeout: 15000,
    });

    // 2. Verify email link from real local SMTP capture
    const verifyMail = await waitForCapturedEmail(
      customerEmail,
      /verify-email\?token=/i
    );
    const unfoldedRaw = verifyMail.raw
      .replace(/=\r?\n/g, "")
      .replace(/=3D/g, "=")
      .replace(/&amp;/g, "&");
    const match = unfoldedRaw.match(
      /https?:\/\/[^\s"'<>]+verify-email\?[^\s"'<>]+/i
    );
    expect(match).toBeTruthy();
    const verifyUrl = new URL(match![0]);
    await page.goto(verifyUrl.pathname + verifyUrl.search);
    await expect(page.getByText(/thành công|verified/i).first()).toBeVisible({
      timeout: 15000,
    });

    // 3. Customer Sign In
    await page.goto("/auth/signin");
    await page.fill("#signin-email", customerEmail);
    await page.fill("#signin-password", customerPassword);
    await page.click('button[type="submit"]');
    await page.waitForURL(/\/account/, { timeout: 15000 });

    // 4. Server-side RBAC check: Customer blocked from /admin (403)
    await page.goto("/admin");
    await expect(page.getByText("403 — Forbidden")).toBeVisible();

    // 5. Browse Shop (15 cakes) & Add Bánh kem dâu tây
    await page.goto("/shop");
    await expect(page.getByText("Bánh kem dâu tây").first()).toBeVisible();
    await page.goto("/products/strawberry-symphony");
    await page.fill("#cake-inscription", "Happy Birthday!");
    await page.getByRole("button", { name: /Thêm vào giỏ hàng/i }).first().click();
    await expect(page.getByTestId("cart-badge-count")).toHaveText("1", {
      timeout: 10000,
    });

    // Close cart drawer if open
    const closeDrawer = page.getByRole("button", { name: "Close cart" });
    if (await closeDrawer.isVisible()) await closeDrawer.click();

    // 6. Simplified 4-Step Cake Studio (walk Steps 1 -> 2 -> 3 -> 4 & add to cart)
    await page.goto("/studio");
    await expect(page.getByTestId("studio-live-price")).toBeVisible();
    await page.getByRole("button", { name: /Tiếp theo|Next Step/i }).click(); // Step 2
    await page.getByRole("button", { name: /Tiếp theo|Next Step/i }).click(); // Step 3
    await page.fill("#studio-inscription", "Chuc Mung");
    await page.getByRole("button", { name: /Tiếp theo|Next Step/i }).click(); // Step 4
    await page.getByRole("button", { name: /Thêm vào giỏ hàng/i }).first().click();
    await expect(page.getByTestId("cart-badge-count")).toHaveText("2", {
      timeout: 12000,
    });

    // 7. Simplified 1-Page Checkout (Apply voucher MAISON10 + COD)
    await page.goto("/checkout");
    await page.fill("#chk-name", "Minh Anh Tran");
    await page.fill("#chk-email", customerEmail);
    await page.fill("#chk-phone", "0909888777");
    await page.fill("#chk-address", "42 Xuan Thuy, Thao Dien");

    const couponField = page.getByPlaceholder(/MAISON10/i);
    if (await couponField.isVisible()) {
      await couponField.fill("MAISON10");
      await page.getByRole("button", { name: /Áp dụng|Apply/i }).click();
      await expect(page.getByText("MAISON10")).toBeVisible({ timeout: 8000 });
    }

    await page.getByRole("button", { name: /Đặt bánh ngay|Place Order/i }).click();
    const orderNumberEl = page.getByTestId("success-order-number");
    await expect(orderNumberEl).toBeVisible({ timeout: 15000 });
    const orderNumber = (await orderNumberEl.textContent())!.trim();
    expect(orderNumber).toMatch(/^MDC-/);

    // Verify ORDER_RECEIVED email sent via real local SMTP
    await waitForCapturedEmail(customerEmail, new RegExp(orderNumber, "i"));

    // 8. Admin Sign In -> Orders -> Confirm, Prepare, Complete & Mark Paid (awards Maison Rewards points!)
    const adminContext = await context.browser()!.newContext({
      baseURL: "http://127.0.0.1:3000",
    });
    const adminPage = await adminContext.newPage();
    await adminPage.goto("/auth/signin");
    await adminPage.fill("#signin-email", ADMIN_EMAIL);
    await adminPage.fill("#signin-password", ADMIN_PASSWORD);
    await adminPage.click('button[type="submit"]');
    await adminPage.waitForURL(/\/admin/, { timeout: 15000 });

    await adminPage.goto(`/admin/orders?q=${orderNumber}`);
    await expect(adminPage.getByText(orderNumber).first()).toBeVisible({
      timeout: 10000,
    });
    await adminPage.getByRole("button", { name: /Xử lý|Manage/i }).first().click();

    // Confirm -> Preparing -> Completed -> Paid
    await adminPage.getByRole("button", { name: /→ Đã xác nhận/i }).click();
    await expect(adminPage.getByRole("button", { name: /→ Đang chuẩn bị/i })).toBeVisible({
      timeout: 10000,
    });
    await adminPage.getByRole("button", { name: /→ Đang chuẩn bị/i }).click();
    await expect(adminPage.getByRole("button", { name: /→ Hoàn thành/i })).toBeVisible({
      timeout: 10000,
    });
    await adminPage.getByRole("button", { name: /→ Hoàn thành/i }).click();
    await adminPage.getByRole("button", { name: /Xác nhận đã thanh toán/i }).click();
    await expect(adminPage.getByText(/Maison Rewards/i).first()).toBeVisible({
      timeout: 10000,
    });

    // Verify Print / PDF Order Slip preview modal
    await adminPage.getByRole("button", { name: /In \/ Lưu PDF/i }).click();
    await expect(adminPage.getByText("PHIẾU ĐẶT HÀNG", { exact: true })).toBeVisible();
    await expect(adminPage.getByText(/không thay thế hóa đơn giá trị gia tăng/i)).toBeVisible();
    await adminPage.getByRole("button", { name: /^Đóng$/i }).click();

    // Navigate to Admin Reports & verify real browser Excel (.xlsx) download + all 5 report types
    await adminPage.goto("/admin/reports");
    const downloadPromise = adminPage.waitForEvent("download");
    await adminPage.getByTestId("export-excel-orders").click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe("maison-de-cake-don-hang.xlsx");

    for (const reportType of ["products", "orders", "customers", "revenue", "loyalty"]) {
      const result = await adminPage.evaluate(async (t) => {
        const res = await fetch(`/api/admin/export?type=${t}`);
        const buf = new Uint8Array(await res.arrayBuffer());
        return {
          status: res.status,
          ct: res.headers.get("content-type") || "",
          b0: buf[0],
          b1: buf[1],
          len: buf.length,
        };
      }, reportType);
      expect(result.status).toBe(200);
      expect(result.ct).toContain("spreadsheetml.sheet");
      expect(result.b0).toBe(0x50); // 'P'
      expect(result.b1).toBe(0x4b); // 'K'
      expect(result.len).toBeGreaterThan(2000);
    }

    await adminContext.close();

    // 9. Customer checks Maison Rewards tab -> sees awarded points > 0!
    await page.goto("/account?tab=rewards");
    const balanceEl = page.getByTestId("loyalty-points-balance");
    await expect(balanceEl).toBeVisible({ timeout: 10000 });
    await page.waitForTimeout(900); // allow count-up to finish
    const pointsText = (await balanceEl.textContent()) || "0";
    const earnedPoints = parseInt(pointsText.replace(/\D/g, ""), 10);
    expect(earnedPoints).toBeGreaterThan(50);

    // 10. Customer redeems points on a 2nd cake purchase!
    await page.goto("/products/midnight-chocolate");
    await page.getByRole("button", { name: /Mua ngay|Buy Now/i }).click();
    await page.waitForURL(/\/checkout/, { timeout: 12000 });
    await expect(page.getByText(/Sử dụng điểm Maison Rewards/i)).toBeVisible();
    await page.getByLabel(/Dùng điểm giảm giá đơn này/i).check();
    await page.fill("#chk-address", "42 Xuan Thuy, Thao Dien");
    await page.getByRole("button", { name: /Đặt bánh ngay/i }).click();
    await expect(page.getByTestId("success-order-number")).toBeVisible({
      timeout: 15000,
    });

    // 11. Verify all 4 combinations: VI/Light, VI/Dark, EN/Dark, EN/Light
    await page.goto("/vi");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      /Ngọt ngào cho mọi khoảnh khắc/i
    );
    await page.getByRole("button", { name: /Sáng \/ Tối|Light \/ Dark/i }).first().click();
    await expect(page.locator("html")).toHaveClass(/dark/);

    await page.getByRole("button", { name: "EN", exact: true }).click();
    await page.waitForURL(/\/en/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      /Sweet moments made fresh daily/i
    );
    await expect(page.locator("html")).toHaveClass(/dark/);

    await page.getByRole("button", { name: /Sáng \/ Tối|Light \/ Dark/i }).first().click();
    await expect(page.locator("html")).not.toHaveClass(/dark/);
  });
});
