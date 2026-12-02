"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { fail } from "@/lib/action-result";
import { BUDGET_CATEGORIES, COST_TYPES, INCOME_TYPES } from "@/lib/constants";
import { addDays, parseDateInput, today } from "@/lib/dates";
import { MAX_FILE_BYTES, saveUpload, savePhoto } from "@/lib/uploads";
import { syncInvoice } from "@/lib/invoice-sync";
import { parseMoney, removeGst } from "@/lib/money";
import { getSettings } from "@/lib/data";

const clean = (s: string | undefined) => (s ?? "").trim() || null;

/** Typed amount → ex-GST cents (if they typed the inc-GST total off an invoice, take the GST out). */
async function exGstCents(amount: string, includesGst: boolean) {
  const cents = parseMoney(amount);
  if (cents === null || cents <= 0) return null;
  if (!includesGst) return cents;
  const settings = await getSettings();
  return removeGst(cents, settings.gstRateBps);
}

// ---------------------------------------------------------------- Money Out

export type CostInput = {
  id?: string;
  projectId: string;
  category: string; // budget line it belongs to ("" = none)
  tradeId: string;
  type: string;
  status: string;
  description: string;
  supplierName: string;
  invoiceNumber: string;
  amount: string;
  includesGst: boolean;
  date: string;
  dueDate: string; // bills only ("" = default terms)
  paid: boolean;
  paidDate: string;
};

export async function saveCost(input: CostInput) {
  await requireUser();
  const errors: Record<string, string> = {};
  if (!input.description.trim()) errors.description = "Please say what it was for.";
  if (!COST_TYPES.some((t) => t.code === input.type)) errors.type = "Please choose a type.";
  if (input.status !== "COMMITTED" && input.status !== "SPENT") errors.status = "Please choose committed or spent.";
  if (input.category && !BUDGET_CATEGORIES.some((c) => c.code === input.category)) errors.category = "Unknown budget line.";
  const amount = await exGstCents(input.amount, input.includesGst);
  if (amount === null) errors.amount = "Please enter the amount in dollars, like 1200.";
  const date = parseDateInput(input.date);
  if (!date) errors.date = "Please pick a date.";
  const isBill = input.status === "SPENT";
  let dueDate: Date | null = null;
  let paidDate: Date | null = null;
  if (isBill && date) {
    if (input.dueDate) {
      dueDate = parseDateInput(input.dueDate);
      if (!dueDate) errors.dueDate = "Please pick a valid due date.";
    } else {
      dueDate = addDays(date, (await getSettings()).billTermsDays);
    }
    if (input.paid) {
      paidDate = parseDateInput(input.paidDate) ?? today();
    }
  }
  if (Object.keys(errors).length) return fail(Object.values(errors)[0], errors);

  let budgetLineId: string | null = null;
  if (input.category) {
    const sortOrder = BUDGET_CATEGORIES.findIndex((c) => c.code === input.category);
    const line = await db.budgetLine.upsert({
      where: { projectId_category: { projectId: input.projectId, category: input.category } },
      update: {},
      create: { projectId: input.projectId, category: input.category, budgetCents: 0, sortOrder },
    });
    budgetLineId = line.id;
  }
  const data = {
    budgetLineId, tradeId: input.tradeId || null, type: input.type, status: input.status, description: input.description.trim(),
    supplierName: clean(input.supplierName), invoiceNumber: clean(input.invoiceNumber), amountCents: amount!, date: date!,
    dueDate, paidDate,
  };
  const id = input.id
    ? (await db.costEntry.update({ where: { id: input.id }, data })).id
    : (await db.costEntry.create({ data: { ...data, projectId: input.projectId } })).id;
  revalidatePath("/", "layout");
  return { ok: true as const, data: { id } };
}

/** One tap: a bill has been paid today (or undo that). */
export async function markBillPaid(id: string, paid: boolean) {
  await requireUser();
  await db.costEntry.update({ where: { id }, data: { paidDate: paid ? today() : null } });
  revalidatePath("/", "layout");
  return { ok: true as const };
}

/** Attach the supplier's invoice (photo or PDF) to a bill. */
export async function attachBillFile(costId: string, formData: FormData) {
  await requireUser();
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) return fail("Please choose a file.");
  if (file.size > MAX_FILE_BYTES) return fail("That file is too big. It must be under 25 MB.");
  const path = file.type.startsWith("image/") ? await savePhoto(`bills/${costId}`, file) : await saveUpload(`bills/${costId}`, file);
  await db.costEntry.update({ where: { id: costId }, data: { billFilePath: path, billFileName: file.name } });
  revalidatePath("/", "layout");
  return { ok: true as const };
}

export async function removeBillFile(costId: string) {
  await requireUser();
  await db.costEntry.update({ where: { id: costId }, data: { billFilePath: null, billFileName: null } });
  revalidatePath("/", "layout");
  return { ok: true as const };
}

// ---------------------------------------------------------------- Money In

export type IncomeInput = {
  id?: string;
  projectId: string;
  type: string;
  reference: string;
  description: string;
  amount: string;
  includesGst: boolean;
  dateRaised: string;
  paid: boolean;
  datePaid: string;
};

export async function saveIncome(input: IncomeInput) {
  await requireUser();
  const errors: Record<string, string> = {};
  if (!input.description.trim()) errors.description = "Please say what the invoice was for.";
  if (!INCOME_TYPES.some((t) => t.code === input.type)) errors.type = "Please choose a type.";
  const amount = await exGstCents(input.amount, input.includesGst);
  if (amount === null) errors.amount = "Please enter the amount in dollars, like 24800.";
  const raised = parseDateInput(input.dateRaised);
  if (!raised) errors.dateRaised = "Please pick the invoice date.";
  const paid = input.paid ? parseDateInput(input.datePaid) : null;
  if (input.paid && !paid) errors.datePaid = "Please pick the date it was paid.";
  if (Object.keys(errors).length) return fail(Object.values(errors)[0], errors);

  const data = {
    type: input.type, reference: clean(input.reference), description: input.description.trim(),
    amountCents: amount!, dateRaised: raised!, datePaid: paid,
  };
  if (input.id) await db.incomeEntry.update({ where: { id: input.id }, data });
  else await db.incomeEntry.create({ data: { ...data, projectId: input.projectId } });
  revalidatePath("/", "layout");
  return { ok: true as const };
}

/** One tap: "Paid today". */
export async function markIncomePaid(id: string, paid: boolean) {
  await requireUser();
  const linked = await db.incomeEntry.findUnique({ where: { id } });
  if (linked?.invoiceId) {
    // Money In made from an invoice: mark the invoice itself, which keeps everything in step
    await db.$transaction(async (tx) => {
      await tx.invoice.update({ where: { id: linked.invoiceId! }, data: { status: paid ? "PAID" : "SENT", paidDate: paid ? today() : null } });
      await syncInvoice(tx, linked.invoiceId!);
    });
    revalidatePath("/", "layout");
    return { ok: true as const };
  }
  const entry = await db.incomeEntry.update({ where: { id }, data: { datePaid: paid ? today() : null } });
  // Keep a linked extra cost in step
  if (entry.variationId) {
    const v = await db.variation.findUnique({ where: { id: entry.variationId } });
    if (v && paid && v.status === "INVOICED") await db.variation.update({ where: { id: v.id }, data: { status: "PAID", paidAt: new Date() } });
    if (v && !paid && v.status === "PAID") await db.variation.update({ where: { id: v.id }, data: { status: "INVOICED", paidAt: null } });
  }
  revalidatePath("/", "layout");
  return { ok: true as const };
}
