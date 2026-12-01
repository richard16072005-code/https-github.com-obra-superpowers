"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { fail } from "@/lib/action-result";
import { BUDGET_CATEGORIES, COST_TYPES, INCOME_TYPES } from "@/lib/constants";
import { parseDateInput, today } from "@/lib/dates";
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
  };
  if (input.id) await db.costEntry.update({ where: { id: input.id }, data });
  else await db.costEntry.create({ data: { ...data, projectId: input.projectId } });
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
