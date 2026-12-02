import { renderToBuffer } from "@react-pdf/renderer";
import { getCurrentUser } from "@/lib/auth";
import { getSettings } from "@/lib/data";
import { loadInvoice } from "@/lib/invoice-data";
import { loadLogo } from "@/lib/pdf/common";
import { TaxInvoice } from "@/lib/pdf/tax-invoice";
import { invoiceNumber, invoiceTotals } from "@/lib/invoicing";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await getCurrentUser())) return new Response("Please sign in", { status: 401 });
  const { id } = await params;
  const inv = await loadInvoice(id);
  if (!inv) return new Response("Not found", { status: 404 });
  const settings = await getSettings();
  const t = invoiceTotals(inv.lines, settings.gstRateBps);
  const number = invoiceNumber(inv.number);
  const pdf = await renderToBuffer(
    <TaxInvoice
      company={settings}
      logo={await loadLogo(settings.logoPath)}
      number={number}
      issueDate={inv.issueDate}
      dueDate={inv.dueDate}
      client={{ name: inv.project.clientName, address: inv.project.siteAddress, project: inv.project.name }}
      lines={inv.lines}
      subtotalCents={t.subtotalCents}
      gstCents={t.gstCents}
      totalCents={t.totalCents}
      gstBps={settings.gstRateBps}
      notes={inv.notes}
      paid={inv.status === "PAID" ? inv.paidDate : null}
    />
  );
  const file = `${number} ${inv.project.clientName}.pdf`.replace(/[^\w .&-]/g, "");
  return new Response(new Uint8Array(pdf), {
    headers: { "Content-Type": "application/pdf", "Content-Disposition": `inline; filename="${file}"`, "Cache-Control": "no-store" },
  });
}
