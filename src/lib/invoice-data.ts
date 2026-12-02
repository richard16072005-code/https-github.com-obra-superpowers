import "server-only";
import { db } from "./db";
import { getProjectsWithFinance } from "./data";
import { variationNumber } from "./constants";
import type { EditorProject } from "@/components/invoices/invoice-editor";

/** Projects for the invoice editor, with what's been claimed and approved extras not yet invoiced. */
export async function editorProjects(includeVariationIds: string[] = []): Promise<EditorProject[]> {
  const projects = await getProjectsWithFinance();
  const order = ["IN_PROGRESS", "WON", "ON_HOLD", "COMPLETE", "QUOTED"];
  return [...projects]
    .sort((a, b) => order.indexOf(a.status) - order.indexOf(b.status))
    .map((p) => ({
      id: p.id,
      name: p.name,
      clientName: p.clientName,
      siteAddress: p.siteAddress,
      contractCents: p.finance.revenueCents,
      invoicedCents: p.finance.invoicedCents,
      extras: p.variations
        .filter((v) => v.whoPays === "CLIENT" && (v.status === "APPROVED" || includeVariationIds.includes(v.id)))
        .map((v) => ({ id: v.id, label: `${variationNumber(v.number)}: ${v.title}`, priceCents: v.priceCents })),
    }));
}

export async function loadInvoice(id: string) {
  return db.invoice.findFirst({
    where: { id, deletedAt: null, project: { deletedAt: null } },
    include: { project: true, lines: { orderBy: { sortOrder: "asc" } } },
  });
}
