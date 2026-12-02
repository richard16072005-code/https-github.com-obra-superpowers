"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { fail } from "@/lib/action-result";
import { syncInvoice } from "@/lib/invoice-sync";

/**
 * Soft delete ("move to the bin") and restore, for anything with a deletedAt column.
 * Lets every delete offer an Undo button.
 */
const KINDS = {
  project: db.project,
  trade: db.trade,
  stage: db.stage,
  variation: db.variation,
  cost: db.costEntry,
  income: db.incomeEntry,
  file: db.projectFile,
  template: db.budgetTemplate,
  invoice: db.invoice,
} as const;

export type BinKind = keyof typeof KINDS;

async function setDeleted(kind: BinKind, id: string, deletedAt: Date | null) {
  await requireUser();
  if (!(kind in KINDS)) return fail("Unknown item type.");
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const model = KINDS[kind] as any;
  try {
    await model.update({ where: { id }, data: { deletedAt } });
    // Deleting / restoring an invoice also removes / restores its Money In entry and extra-cost status
    if (kind === "invoice") await syncInvoice(db, id);
  } catch {
    return fail("That item couldn't be found. It may already have been removed.");
  }
  revalidatePath("/", "layout");
  return { ok: true as const };
}

export async function moveToBin(kind: BinKind, id: string) {
  return setDeleted(kind, id, new Date());
}

export async function restoreFromBin(kind: BinKind, id: string) {
  return setDeleted(kind, id, null);
}
