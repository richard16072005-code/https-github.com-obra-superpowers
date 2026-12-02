import "server-only";
import type { Prisma, PrismaClient } from "@prisma/client";
import { invoiceNumber, invoiceTotals } from "./invoicing";

type Tx = Prisma.TransactionClient | PrismaClient;

/**
 * Keep everything that hangs off an invoice in step with it:
 *  - Sent / paid invoice → one Money In entry (amount ex GST, raised on the invoice date, paid date)
 *  - Draft or deleted invoice → that Money In entry is removed
 *  - Extra costs billed on it → Invoiced (or Paid); back to Approved if the invoice goes back to draft/deleted
 * `releasedVariationIds` = extra costs that were on the invoice before an edit and aren't any more.
 */
export async function syncInvoice(tx: Tx, invoiceId: string, releasedVariationIds: string[] = []) {
  const inv = await tx.invoice.findUnique({ where: { id: invoiceId }, include: { lines: { orderBy: { sortOrder: "asc" } }, income: true } });
  if (!inv) return;
  const live = !inv.deletedAt && inv.status !== "DRAFT";
  const paid = live && inv.status === "PAID";

  if (live) {
    const { subtotalCents } = invoiceTotals(inv.lines);
    const allVariations = inv.lines.length > 0 && inv.lines.every((l) => l.variationId);
    const description = inv.lines.length === 0 ? "Invoice" : inv.lines.length === 1 ? inv.lines[0].description : `${inv.lines[0].description} + ${inv.lines.length - 1} more`;
    const data = {
      projectId: inv.projectId,
      type: allVariations ? "VARIATION" : "PROGRESS_CLAIM",
      reference: invoiceNumber(inv.number),
      description,
      amountCents: subtotalCents,
      dateRaised: inv.issueDate,
      datePaid: paid ? inv.paidDate : null,
      deletedAt: null,
    };
    if (inv.income) await tx.incomeEntry.update({ where: { id: inv.income.id }, data });
    else await tx.incomeEntry.create({ data: { ...data, invoiceId: inv.id } });
  } else if (inv.income && !inv.income.deletedAt) {
    await tx.incomeEntry.update({ where: { id: inv.income.id }, data: { deletedAt: new Date() } });
  }

  const onInvoice = inv.lines.map((l) => l.variationId).filter((v): v is string => !!v);
  for (const vid of onInvoice) {
    if (live) {
      await tx.variation.update({
        where: { id: vid },
        data: { status: paid ? "PAID" : "INVOICED", invoicedAt: inv.sentAt ?? inv.issueDate, paidAt: paid ? inv.paidDate : null },
      });
    } else {
      await release(tx, vid);
    }
  }
  for (const vid of releasedVariationIds.filter((v) => !onInvoice.includes(v))) await release(tx, vid);
}

/** Put an extra cost back to Approved, unless another live invoice still bills it. */
async function release(tx: Tx, variationId: string) {
  const other = await tx.invoiceLine.findFirst({
    where: { variationId, invoice: { deletedAt: null, status: { not: "DRAFT" } } },
  });
  if (other) return;
  const v = await tx.variation.findUnique({ where: { id: variationId } });
  if (v && (v.status === "INVOICED" || v.status === "PAID")) {
    await tx.variation.update({ where: { id: variationId }, data: { status: "APPROVED", invoicedAt: null, paidAt: null } });
  }
}
