import { renderToBuffer } from "@react-pdf/renderer";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { getSettings } from "@/lib/data";
import { loadLogo } from "@/lib/pdf/common";
import { VariationNotice } from "@/lib/pdf/variation-notice";
import { readUpload } from "@/lib/uploads";
import { categoryLabel, variationNumber, variationReasonLabel, whoPaysLabel } from "@/lib/constants";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await getCurrentUser())) return new Response("Please sign in", { status: 401 });
  const { id } = await params;
  const v = await db.variation.findFirst({
    where: { id, deletedAt: null },
    include: { project: true, budgetLine: true, trade: true, raisedBy: true, photos: { orderBy: { createdAt: "asc" } } },
  });
  if (!v) return new Response("Not found", { status: 404 });
  const settings = await getSettings();

  const photos: { data: Buffer; format: "jpg" | "png" }[] = [];
  for (const p of v.photos.slice(0, 6)) {
    const lower = p.path.toLowerCase();
    if (!/\.(jpe?g|png)$/.test(lower)) continue; // PDF can only show JPEG/PNG
    try {
      photos.push({ data: await readUpload(p.path), format: lower.endsWith(".png") ? "png" : "jpg" });
    } catch {
      // missing file: skip it
    }
  }

  const number = variationNumber(v.number);
  const pdf = await renderToBuffer(
    <VariationNotice
      company={settings}
      logo={await loadLogo(settings.logoPath)}
      number={number}
      title={v.title}
      description={v.description}
      reason={variationReasonLabel(v.reason)}
      trade={[v.budgetLine ? categoryLabel(v.budgetLine.category) : null, v.trade?.businessName].filter(Boolean).join(" · ") || "Not specified"}
      raisedAt={v.raisedAt}
      raisedBy={v.raisedBy?.name ?? null}
      extraDays={v.extraDays}
      project={v.project}
      clientPays={v.whoPays === "CLIENT"}
      whoPaysText={whoPaysLabel(v.whoPays)}
      costCents={v.costCents}
      priceCents={v.priceCents}
      markupBps={v.markupBps}
      gstBps={settings.gstRateBps}
      photos={photos}
    />
  );
  const fileName = `${number} ${v.project.name}.pdf`.replace(/[^\w .&-]/g, "");
  return new Response(new Uint8Array(pdf), {
    headers: { "Content-Type": "application/pdf", "Content-Disposition": `inline; filename="${fileName}"`, "Cache-Control": "no-store" },
  });
}
