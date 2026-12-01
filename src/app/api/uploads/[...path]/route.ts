import { getCurrentUser } from "@/lib/auth";
import { contentTypeFor, readUpload } from "@/lib/uploads";

// Serves photos and project files to signed-in staff only.
export async function GET(req: Request, { params }: { params: Promise<{ path: string[] }> }) {
  if (!(await getCurrentUser())) return new Response("Please sign in", { status: 401 });
  const { path } = await params;
  const rel = path.map(decodeURIComponent).join("/");
  try {
    const data = await readUpload(rel);
    const download = new URL(req.url).searchParams.get("name");
    return new Response(new Uint8Array(data), {
      headers: {
        "Content-Type": contentTypeFor(rel),
        "Cache-Control": "private, max-age=3600",
        ...(download ? { "Content-Disposition": `attachment; filename="${download.replace(/["\\\r\n]/g, "")}"` } : {}),
      },
    });
  } catch {
    return new Response("File not found", { status: 404 });
  }
}
