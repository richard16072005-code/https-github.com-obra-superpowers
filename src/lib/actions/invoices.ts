"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { fail } from "@/lib/action-result";
import { parseDateInput, today } from "@/lib/dates";
import { parseMoney } from "@/lib/money";
import { syncInvoice } from "@/lib/invoice-sync";

export type InvoiceLineInput = { description: string; amount: string; variationId: string };
export type InvoiceInput = {
  id?: string;
  projectId: string;
  issueDate: string;
  dueDate: string;
  notes: string;
  lines: InvoiceLineInput[];
  send: boolean; // save and mark as sent straight away
};

export async function saveInvoice(input: InvoiceInput) {
  await requireUser();
  const errors: Record<string, string> = {};
  const project = input.projectId ? await db.project.findFirst({ where: { id: input.projectId, deletedAt: null } }) : null;
  if (!project) errors.projectId = "Please choose the project.";
  const issue = parseDateInput(input.issueDate);
  const due = parseDateInput(input.dueDate);
  if (!issue) errors.issueDate = "Please pick the invoice date.";
  if (!due) errors.dueDate = "Please pick the due date.";
  if (issue && due && due < issue) errors.dueDate = "The due date is before the invoice date.";
  const lines = input.lines
    .map((l, i) => ({ ...l, i, cents: parseMoney(l.amount) }))
    .filter((l) => l.description.trim() || l.amount.trim());
  if (lines.length === 0) errors.lines = "Please add at least one line.";
  for (const l of lines) {
    if (!l.description.trim()) errors[`line${l.i}`] = "Every line needs a description.";
    else if (l.cents === null || l.cents === 0) errors[`line${l.i}`] = `Please enter an amount for "${l.description.trim()}".`;
  }
  if (Object.keys(errors).length) return fail(Object.values(errors)[0], errors);

  const existing = input.id ? await db.invoice.findUnique({ where: { id: input.id }, include: { lines: true } }) : null;
  if (input.id && !existing) return fail("That invoice couldn't be found.");
  if (existing?.status === "PAID") return fail("This invoice has been paid, so it can't be changed. Mark it as unpaid first.");

  // Extra costs can only be billed once
  const varIds = lines.map((l) => l.variationId).filter(Boolean);
  if (varIds.length) {
    const vs = await db.variation.findMany({ where: { id: { in: varIds } } });
    const mine = new Set(existing?.lines.map((l) => l.variationId).filter(Boolean));
    const bad = vs.find((v) => v.projectId !== input.projectId || (v.status !== "APPROVED" && !mine.has(v.id)) || v.whoPays !== "CLIENT");
    if (bad) return fail(`"${bad.title}" can't go on this invoice: it isn't an approved extra cost the client pays for, or it's already been invoiced.`);
  }

  const id = await db.$transaction(async (tx) => {
    const lineData = lines.map((l, i) => ({ description: l.description.trim(), amountCents: l.cents!, variationId: l.variationId || null, sortOrder: i }));
    const status = existing ? (input.send && existing.status === "DRAFT" ? "SENT" : existing.status) : input.send ? "SENT" : "DRAFT";
    const base = { projectId: input.projectId, issueDate: issue!, dueDate: due!, notes: input.notes.trim() || null, status, sentAt: status === "SENT" ? existing?.sentAt ?? new Date() : null };
    let invId: string;
    if (existing) {
      await tx.invoiceLine.deleteMany({ where: { invoiceId: existing.id } });
      await tx.invoice.update({ where: { id: existing.id }, data: { ...base, lines: { create: lineData } } });
      invId = existing.id;
    } else {
      const last = await tx.invoice.aggregate({ _max: { number: true } });
      invId = (await tx.invoice.create({ data: { ...base, number: (last._max.number ?? 0) + 1, lines: { create: lineData } } })).id;
    }
    const before = existing?.lines.map((l) => l.variationId).filter((v): v is string => !!v) ?? [];
    await syncInvoice(tx, invId, before);
    return invId;
  });
  revalidatePath("/", "layout");
  return { ok: true as const, data: { id } };
}

/** Draft → Sent → Paid, and back again. */
export async function setInvoiceStatus(id: string, to: "DRAFT" | "SENT" | "PAID", paidDate?: string) {
  await requireUser();
  const inv = await db.invoice.findFirst({ where: { id, deletedAt: null } });
  if (!inv) return fail("That invoice couldn't be found.");
  const paid = to === "PAID" ? (paidDate ? parseDateInput(paidDate) : today()) : null;
  if (to === "PAID" && !paid) return fail("Please pick the date it was paid.");
  await db.$transaction(async (tx) => {
    await tx.invoice.update({
      where: { id },
      data: { status: to, paidDate: paid, sentAt: to === "DRAFT" ? null : inv.sentAt ?? new Date() },
    });
    await syncInvoice(tx, id);
  });
  revalidatePath("/", "layout");
  return { ok: true as const };
}
