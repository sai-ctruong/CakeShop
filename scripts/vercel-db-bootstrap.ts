import { execSync } from "child_process";
import { PrismaClient, UserRole } from "@prisma/client";
import bcrypt from "bcryptjs";

async function main() {
  if (process.env.VERCEL !== "1") {
    console.log("[bootstrap] Non-Vercel environment — skipping automatic DB bootstrap.");
    return;
  }

  if (!process.env.DATABASE_URL) {
    console.log("[bootstrap] DATABASE_URL not set — skipping DB bootstrap.");
    return;
  }

  console.log("[bootstrap] Running Prisma migrations...");
  execSync("npx prisma migrate deploy", { stdio: "inherit" });

  const prisma = new PrismaClient({
    datasourceUrl: process.env.DATABASE_URL,
  });

  try {
    const productCount = await prisma.product.count();
    if (productCount === 0) {
      console.log("[bootstrap] Empty database detected — seeding 15 cakes & bakery defaults...");
      execSync("npx tsx prisma/seed.ts", { stdio: "inherit" });
    } else {
      console.log(`[bootstrap] Catalog already seeded (${productCount} products) — skipping seed.`);
    }

    const adminEmail = (process.env.ADMIN_INITIAL_EMAIL || "").toLowerCase().trim();
    const adminPassword = process.env.ADMIN_INITIAL_PASSWORD || "";

    if (adminEmail && adminEmail.includes("@") && adminPassword.length >= 10) {
      const existing = await prisma.user.findUnique({ where: { email: adminEmail } });
      if (!existing) {
        const passwordHash = await bcrypt.hash(adminPassword, 12);
        await prisma.user.create({
          data: {
            email: adminEmail,
            name: "Maison Admin",
            role: UserRole.ADMIN,
            passwordHash,
            emailVerified: new Date(),
            isActive: true,
            preferredLocale: "vi",
          },
        });
        console.log(`[bootstrap] Created initial ADMIN account: ${adminEmail}`);
      } else if (existing.role !== UserRole.ADMIN) {
        await prisma.user.update({
          where: { id: existing.id },
          data: { role: UserRole.ADMIN, emailVerified: existing.emailVerified ?? new Date() },
        });
        console.log(`[bootstrap] Elevated existing account to ADMIN: ${adminEmail}`);
      } else {
        console.log(`[bootstrap] ADMIN account already present: ${adminEmail}`);
      }
    }
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error("[bootstrap] Database bootstrap failed:", err);
  process.exit(1);
});
