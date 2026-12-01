import { readFile } from "node:fs/promises";
import path from "node:path";
import { db } from "@/lib/db";
import { contentTypeFor, readUpload } from "@/lib/uploads";

// The company logo: the one uploaded in Settings, or the built-in /public/logo.png.
// Public (no sign-in) because the login page shows it.
export async function GET() {
  const settings = await db.companySettings.findUnique({ where: { id: 1 } });
  const custom = settings?.logoPath && settings.logoPath.startsWith("logo/") ? settings.logoPath : null;
  try {
    const data = custom ? await readUpload(custom) : await readFile(path.join(process.cwd(), "public", "logo.png"));
    return new Response(new Uint8Array(data), {
      headers: { "Content-Type": contentTypeFor(custom ?? "logo.png"), "Cache-Control": "no-cache" },
    });
  } catch {
    return new Response("No logo", { status: 404 });
  }
}
