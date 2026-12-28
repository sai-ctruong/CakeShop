import fs from "fs";
import path from "path";
import { PrismaClient, UserRole } from "@prisma/client";
import bcrypt from "bcryptjs";
import readline from "readline";

const envPath = path.resolve(process.cwd(), ".env");
if (fs.existsSync(envPath) && !process.env.DATABASE_URL) {
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const m = line.match(/^([A-Z0-9_]+)="?([^"]*)"?$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
  }
}

const prisma = new PrismaClient();

function prompt(question: string): Promise<string> {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer.trim());
    });
  });
}

async function main() {
  const args = process.argv.slice(2);
  const getArg = (flag: string) => {
    const idx = args.indexOf(flag);
    return idx >= 0 ? args[idx + 1] : undefined;
  };

  const roleArg = (getArg("--role") || "ADMIN").toUpperCase();
  if (roleArg !== "ADMIN" && roleArg !== "STAFF") {
    console.error("Role must be ADMIN or STAFF.");
    process.exit(1);
  }
  const role = roleArg as UserRole;

  const email = (
    getArg("--email") ||
    process.env.ADMIN_INITIAL_EMAIL ||
    (await prompt("Email: "))
  )
    .toLowerCase()
    .trim();

  const name =
    getArg("--name") ||
    (role === "ADMIN" ? "Maison Admin" : "Maison Pastry Staff");

  const password =
    getArg("--password") ||
    process.env.ADMIN_INITIAL_PASSWORD ||
    (await prompt("Password (min 10 chars): "));

  if (!email || !email.includes("@")) {
    console.error("Invalid email address.");
    process.exit(1);
  }
  if (!password || password.length < 10) {
    console.error("Password must be at least 10 characters long.");
    process.exit(1);
  }

  const passwordHash = await bcrypt.hash(password, 12);

  const user = await prisma.user.upsert({
    where: { email },
    update: {
      name,
      role,
      passwordHash,
      emailVerified: new Date(),
      isActive: true,
    },
    create: {
      email,
      name,
      role,
      passwordHash,
      emailVerified: new Date(),
      isActive: true,
      preferredLocale: "vi",
    },
  });

  console.log(`Configured ${user.role} account: ${user.email} (id: ${user.id})`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
