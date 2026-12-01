// One-time setup: creates the .env file (with a random login secret) and the database.
// Run with: npm run setup
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { execSync } from "node:child_process";

const run = (cmd) => execSync(cmd, { stdio: "inherit" });

if (!existsSync(".env")) {
  const example = readFileSync(".env.example", "utf8");
  const secret = randomBytes(32).toString("hex");
  writeFileSync(".env", example.replace(/SESSION_SECRET=".*"/, `SESSION_SECRET="${secret}"`));
  console.log("✓ Created .env with a new random login secret");
} else {
  console.log("✓ .env already exists, leaving it as is");
}

run("npx prisma migrate deploy");
run("npx prisma generate");

const fresh = process.argv.includes("--with-sample-data");
if (fresh) run("npm run db:seed");

console.log("\n✓ Setup complete. Start the app with: npm run dev");
