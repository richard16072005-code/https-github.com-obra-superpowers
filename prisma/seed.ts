/**
 * Sample data so every page has something to look at.
 * Run with: npm run db:seed   (safe to re-run; it wipes and re-creates the sample data)
 */
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();

// Starter password for all sample accounts. Change these in Settings once you're up and running.
export const SAMPLE_PASSWORD = "Casava2026!";

async function main() {
  const passwordHash = await bcrypt.hash(SAMPLE_PASSWORD, 10);

  const users = [
    { name: "Daniel Casava", email: "owner@casava.com.au", role: "OWNER" },
    { name: "Priya Nair", email: "pm@casava.com.au", role: "PROJECT_MANAGER" },
    { name: "Karen Walsh", email: "admin@casava.com.au", role: "ADMIN" },
  ];

  for (const u of users) {
    await db.user.upsert({
      where: { email: u.email },
      update: { name: u.name, role: u.role, passwordHash, active: true },
      create: { ...u, passwordHash },
    });
  }

  console.log(`Seeded ${users.length} users. Password for all: ${SAMPLE_PASSWORD}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
