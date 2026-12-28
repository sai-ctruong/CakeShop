import fs from "fs";
import path from "path";
import { processDueOutboxEmails } from "../src/lib/email-outbox";
import { prisma } from "../src/lib/prisma";

const envPath = path.resolve(process.cwd(), ".env");
if (fs.existsSync(envPath) && !process.env.DATABASE_URL) {
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const m = line.match(/^([A-Z0-9_]+)="?([^"]*)"?$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
  }
}

async function main() {
  const res = await processDueOutboxEmails(50);
  console.log(
    `[email-worker] Processed=${res.processed}, Sent=${res.sent}, Failed=${res.failed}`
  );
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
