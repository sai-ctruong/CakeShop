import { describe, it, expect } from "vitest";
import {
  generateSecureToken,
  hashPassword,
  hashToken,
  signWebhookPayload,
  validateImageMagicBytes,
  verifyPassword,
  verifyWebhookSignature,
} from "@/lib/security";
import { evaluateSlotLeadTime } from "@/lib/timezone";

describe("Security, Hashing, Webhook Signatures & Vietnam Timezone Rules", () => {
  it("hashes and verifies passwords with bcrypt", async () => {
    const hash = await hashPassword("MaisonCake2026!");
    expect(hash).not.toContain("MaisonCake2026!");
    expect(await verifyPassword("MaisonCake2026!", hash)).toBe(true);
    expect(await verifyPassword("WrongPassword!", hash)).toBe(false);
  });

  it("produces deterministic SHA-256 hashes for single-use tokens", () => {
    const { rawToken, tokenHash } = generateSecureToken(32);
    expect(rawToken).toHaveLength(64);
    expect(hashToken(rawToken)).toBe(tokenHash);
  });

  it("verifies valid HMAC webhook signatures and rejects tampered payloads", () => {
    const payload = JSON.stringify({ orderNumber: "MDC-1", amountVnd: 420000 });
    const sig = signWebhookPayload(payload, "test-secret");
    expect(verifyWebhookSignature(payload, sig, "test-secret")).toBe(true);
    expect(
      verifyWebhookSignature(
        JSON.stringify({ orderNumber: "MDC-1", amountVnd: 1000 }),
        sig,
        "test-secret"
      )
    ).toBe(false);
    expect(verifyWebhookSignature(payload, sig, "wrong-secret")).toBe(false);
  });

  it("validates JPEG/PNG/WEBP magic bytes and rejects non-images", () => {
    expect(validateImageMagicBytes(Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0])).ext).toBe("jpg");
    expect(validateImageMagicBytes(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0])).ext).toBe("png");
    expect(validateImageMagicBytes(Buffer.from("<script>alert(1)</script>")).valid).toBe(false);
  });

  it("evaluates Vietnam lead-time & rush order rules accurately", () => {
    const now = new Date("2026-12-28T08:00:00+07:00");
    // 14:00 is 6 hours away -> eligible standard for 4h prep cake
    const standard = evaluateSlotLeadTime({
      dateStr: "2026-12-28",
      slotStartTime: "14:00",
      requiredPrepHours: 4,
      rushThresholdHours: 4,
      allowRush: true,
      now,
    });
    expect(standard.eligible).toBe(true);
    expect(standard.isRush).toBe(false);

    // 11:00 is 3 hours away -> rush eligible when allowRush=true
    const rush = evaluateSlotLeadTime({
      dateStr: "2026-12-28",
      slotStartTime: "11:00",
      requiredPrepHours: 4,
      rushThresholdHours: 4,
      allowRush: true,
      now,
    });
    expect(rush.eligible).toBe(true);
    expect(rush.isRush).toBe(true);

    // 09:00 is 1 hour away -> too soon even for rush
    const tooSoon = evaluateSlotLeadTime({
      dateStr: "2026-12-28",
      slotStartTime: "09:00",
      requiredPrepHours: 4,
      rushThresholdHours: 4,
      allowRush: true,
      now,
    });
    expect(tooSoon.eligible).toBe(false);
    expect(tooSoon.reason).toBe("TOO_SOON");
  });
});
