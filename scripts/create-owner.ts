/**
 * Create (or reset) an Owner account. For starting with an empty database.
 *   npx tsx scripts/create-owner.ts "Your Name" you@example.com "a-strong-password"
 */
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const [name, emailArg, password] = process.argv.slice(2);
if (!name || !emailArg || !password || password.length < 8) {
  console.error('Usage: npx tsx scripts/create-owner.ts "Your Name" you@example.com "password (8+ characters)"');
  process.exit(1);
}
const email = emailArg.trim().toLowerCase();
const db = new PrismaClient();
(async () => {
  const passwordHash = await bcrypt.hash(password, 10);
  await db.user.upsert({ where: { email }, update: { name, role: "OWNER", active: true, passwordHash }, create: { name, email, role: "OWNER", passwordHash } });
  await db.companySettings.upsert({ where: { id: 1 }, update: {}, create: { id: 1, companyName: "Casava Construction" } });
  console.log(`✓ Owner account ready: ${email}`);
})().finally(() => db.$disconnect());
