import { readdir, readFile, rm, stat } from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import JSZip from "jszip";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { UPLOAD_ROOT } from "@/lib/uploads";
import { today } from "@/lib/dates";

export const dynamic = "force-dynamic";

async function addFolder(zip: JSZip, dir: string, prefix: string) {
  let entries: string[] = [];
  try {
    entries = await readdir(dir);
  } catch {
    return;
  }
  for (const name of entries) {
    const full = path.join(dir, name);
    const s = await stat(full);
    if (s.isDirectory()) await addFolder(zip, full, `${prefix}/${name}`);
    else zip.file(`${prefix}/${name}`, await readFile(full));
  }
}

/** "Download backup": a zip with a consistent copy of the database plus all uploaded photos and files. */
export async function GET() {
  if (!(await getCurrentUser())) return new Response("Please sign in", { status: 401 });

  // VACUUM INTO makes a clean, consistent copy even while the app is in use
  const snapshot = path.join(os.tmpdir(), `casava-backup-${Date.now()}.db`);
  await db.$executeRawUnsafe(`VACUUM INTO '${snapshot.replace(/'/g, "''")}'`);

  const zip = new JSZip();
  zip.file("casava.db", await readFile(snapshot));
  await rm(snapshot, { force: true });
  await addFolder(zip, UPLOAD_ROOT, "uploads");
  zip.file(
    "README.txt",
    [
      "Casava Construction Hub backup",
      `Made: ${new Date().toISOString()}`,
      "",
      "To restore: stop the app, copy casava.db into the app's prisma folder,",
      "copy the uploads folder into the app folder (replacing the old one), then start the app again.",
      "See README.md in the app folder for step-by-step instructions.",
    ].join("\r\n")
  );
  const data = await zip.generateAsync({ type: "arraybuffer", compression: "DEFLATE" });
  const day = today().toISOString().slice(0, 10);
  return new Response(data, {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="casava-backup-${day}.zip"`,
      "Cache-Control": "no-store",
    },
  });
}
