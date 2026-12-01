"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { fail } from "@/lib/action-result";
import { BUDGET_CATEGORIES, VARIATION_REASONS, WHO_PAYS, categoryLabel, variationNumber } from "@/lib/constants";
import { applyMarkup, parseMoney, parsePercent } from "@/lib/money";
import { today } from "@/lib/dates";
import { calcProjectFinance } from "@/lib/finance";
import { canMove, isEditable } from "@/lib/variation-flow";
import { MAX_FILE_BYTES, savePhoto } from "@/lib/uploads";

export type VariationInput = {
  id?: string;
  projectId: string;
  title: string;
  description: string;
  category: string;
  tradeId: string;
  reason: string;
  cost: string; // dollars as typed, ex GST
  extraDays: string;
  stageId: string;
  whoPays: string;
  markup: string; // % as typed
};

function validate(input: VariationInput) {
  const errors: Record<string, string> = {};
  if (!input.projectId) errors.projectId = "Please choose the project.";
  if (!input.title.trim()) errors.title = "Please give it a short name.";
  if (!input.description.trim()) errors.description = "Please describe what happened.";
  if (!BUDGET_CATEGORIES.some((c) => c.code === input.category && c.code !== "PROFIT_MARGIN" && c.code !== "CONTINGENCY"))
    errors.category = "Please choose which trade it affects.";
  if (!VARIATION_REASONS.some((r) => r.code === input.reason)) errors.reason = "Please choose why it happened.";
  if (!WHO_PAYS.some((w) => w.code === input.whoPays)) errors.whoPays = "Please choose who pays.";
  const cost = parseMoney(input.cost);
  if (cost === null || cost <= 0) errors.cost = "Please enter the cost in dollars, like 1200.";
  const days = input.extraDays.trim() === "" ? 0 : Number(input.extraDays);
  if (!Number.isInteger(days) || days < 0 || days > 365) errors.extraDays = "Please enter a whole number of days (0 if none).";
  const markup = input.whoPays === "CLIENT" ? parsePercent(input.markup) : 0;
  if (markup === null || markup < 0 || markup > 20000) errors.markup = "Please enter a markup percentage, like 15.";
  return { errors, cost: cost ?? 0, days, markup: markup ?? 0 };
}

async function budgetLineFor(projectId: string, category: string, tradeId: string | null) {
  const sortOrder = BUDGET_CATEGORIES.findIndex((c) => c.code === category);
  return db.budgetLine.upsert({
    where: { projectId_category: { projectId, category } },
    update: {},
    create: { projectId, category, budgetCents: 0, tradeId, sortOrder },
  });
}

export async function saveVariation(input: VariationInput) {
  const user = await requireUser();
  const { errors, cost, days, markup } = validate(input);
  if (Object.keys(errors).length) return fail(Object.values(errors)[0], errors);

  const line = await budgetLineFor(input.projectId, input.category, input.tradeId || null);
  const data = {
    title: input.title.trim(),
    description: input.description.trim(),
    budgetLineId: line.id,
    tradeId: input.tradeId || null,
    reason: input.reason,
    costCents: cost,
    markupBps: input.whoPays === "CLIENT" ? markup : 0,
    priceCents: input.whoPays === "CLIENT" ? applyMarkup(cost, markup) : 0,
    whoPays: input.whoPays,
    extraDays: days,
    stageId: input.stageId || null,
  };

  if (input.id) {
    const existing = await db.variation.findUnique({ where: { id: input.id } });
    if (!existing) return fail("That extra cost couldn't be found.");
    if (!isEditable(existing.status)) return fail("This extra cost has already been decided, so it can't be changed. Undo the last step first.");
    await db.variation.update({ where: { id: input.id }, data });
    revalidatePath("/", "layout");
    return { ok: true as const, data: { id: input.id } };
  }

  // Next number for this project (VAR-001, VAR-002…). Retry once if two people save at the same moment.
  for (let attempt = 0; attempt < 3; attempt++) {
    const last = await db.variation.aggregate({ where: { projectId: input.projectId }, _max: { number: true } });
    try {
      const v = await db.variation.create({
        data: { ...data, projectId: input.projectId, number: (last._max.number ?? 0) + 1, status: "DRAFT", raisedById: user.id, raisedAt: new Date() },
      });
      revalidatePath("/", "layout");
      return { ok: true as const, data: { id: v.id } };
    } catch (e) {
      if (attempt === 2) throw e;
    }
  }
  return fail("Couldn't save. Please try again.");
}

// ---------------------------------------------------------------- moving through the steps

export type ApprovalImpact = {
  lineName: string;
  lineBudgetBeforeCents: number;
  lineBudgetAfterCents: number;
  forecastBeforeCents: number;
  forecastAfterCents: number;
  stage: { id: string; name: string } | null;
  extraDays: number;
};

async function forecastFor(projectId: string) {
  const p = await db.project.findUniqueOrThrow({
    where: { id: projectId },
    include: { budgetLines: true, costs: { where: { deletedAt: null } }, variations: { where: { deletedAt: null } }, income: { where: { deletedAt: null } } },
  });
  return calcProjectFinance({ project: p, lines: p.budgetLines, costs: p.costs, variations: p.variations, income: p.income });
}

export async function moveVariation(id: string, to: string) {
  await requireUser();
  const v = await db.variation.findFirst({ where: { id, deletedAt: null }, include: { stage: true, budgetLine: true } });
  if (!v) return fail("That extra cost couldn't be found.");
  if (!canMove(v.status, to, v.whoPays, !!v.sentAt)) return fail("That step isn't available from here.");

  const before = await forecastFor(v.projectId);
  const now = new Date();
  const goingBack =
    (v.status === "SENT" && to === "DRAFT") ||
    (v.status === "APPROVED" && (to === "SENT" || to === "DRAFT")) ||
    (v.status === "REJECTED" && to === "SENT") ||
    (v.status === "INVOICED" && to === "APPROVED") ||
    (v.status === "PAID" && to === "INVOICED");

  const stamp: Record<string, Date | null> = {};
  if (!goingBack) {
    if (to === "SENT") stamp.sentAt = now;
    if (to === "APPROVED" || to === "REJECTED") stamp.decidedAt = now;
    if (to === "INVOICED") stamp.invoicedAt = now;
    if (to === "PAID") stamp.paidAt = now;
  } else {
    if (v.status === "SENT") stamp.sentAt = null;
    if (v.status === "APPROVED" || v.status === "REJECTED") stamp.decidedAt = null;
    if (v.status === "INVOICED") stamp.invoicedAt = null;
    if (v.status === "PAID") stamp.paidAt = null;
  }

  await db.$transaction(async (tx) => {
    await tx.variation.update({ where: { id }, data: { status: to, ...stamp } });
    // Invoicing creates the Money In record; paying marks it paid. Undo reverses it.
    if (v.whoPays === "CLIENT") {
      const income = await tx.incomeEntry.findFirst({ where: { variationId: id, deletedAt: null } });
      if (to === "INVOICED" && !goingBack && !income) {
        await tx.incomeEntry.create({
          data: {
            projectId: v.projectId, variationId: id, type: "VARIATION", reference: variationNumber(v.number),
            description: v.title, amountCents: v.priceCents, dateRaised: today(),
          },
        });
      }
      if (to === "PAID" && income) await tx.incomeEntry.update({ where: { id: income.id }, data: { datePaid: today() } });
      if (v.status === "PAID" && goingBack && income) await tx.incomeEntry.update({ where: { id: income.id }, data: { datePaid: null } });
      if (v.status === "INVOICED" && goingBack && income) await tx.incomeEntry.update({ where: { id: income.id }, data: { deletedAt: now } });
    }
  });

  let impact: ApprovalImpact | null = null;
  if (to === "APPROVED" && !goingBack) {
    const after = await forecastFor(v.projectId);
    const lineBefore = before.lines.find((l) => l.id === v.budgetLineId);
    const lineAfter = after.lines.find((l) => l.id === v.budgetLineId);
    impact = {
      lineName: v.budgetLine ? categoryLabel(v.budgetLine.category) : "the budget",
      lineBudgetBeforeCents: lineBefore?.budgetCents ?? 0,
      lineBudgetAfterCents: lineAfter?.budgetCents ?? 0,
      forecastBeforeCents: before.forecastProfitCents,
      forecastAfterCents: after.forecastProfitCents,
      stage: v.stage && !v.scheduleApplied && v.extraDays > 0 ? { id: v.stage.id, name: v.stage.name } : null,
      extraDays: v.extraDays,
    };
  }
  revalidatePath("/", "layout");
  return { ok: true as const, data: { impact } };
}

/** After approval: push the affected stage (and later ones) out by the extra days. */
export async function applyVariationDays(id: string) {
  await requireUser();
  const v = await db.variation.findUnique({ where: { id } });
  if (!v || !v.stageId || v.extraDays <= 0) return fail("Nothing to move.");
  if (v.scheduleApplied) return fail("Those extra days are already on the schedule.");
  const { pushStageOut } = await import("./projects");
  const res = await pushStageOut(v.stageId, v.extraDays);
  if (!res.ok) return res;
  await db.variation.update({ where: { id }, data: { scheduleApplied: true } });
  revalidatePath("/", "layout");
  return { ok: true as const, data: { moved: res.data.moved } };
}

// ---------------------------------------------------------------- photos

export async function addVariationPhotos(variationId: string, formData: FormData) {
  await requireUser();
  const v = await db.variation.findUnique({ where: { id: variationId } });
  if (!v) return fail("That extra cost couldn't be found.");
  const files = formData.getAll("photos").filter((f): f is File => f instanceof File && f.size > 0);
  if (files.length === 0) return fail("Please choose a photo.");
  const tooBig = files.find((f) => f.size > MAX_FILE_BYTES);
  if (tooBig) return fail(`"${tooBig.name}" is too big. Photos must be under 25 MB.`);
  for (const file of files) {
    if (!file.type.startsWith("image/")) return fail(`"${file.name}" isn't a photo.`);
    const path = await savePhoto(`variations/${variationId}`, file);
    await db.variationPhoto.create({ data: { variationId, path } });
  }
  revalidatePath(`/variations/${variationId}`);
  return { ok: true as const, data: { count: files.length } };
}

export async function removeVariationPhoto(photoId: string) {
  await requireUser();
  const photo = await db.variationPhoto.findUnique({ where: { id: photoId } });
  if (!photo) return fail("That photo couldn't be found.");
  await db.variationPhoto.delete({ where: { id: photoId } });
  revalidatePath(`/variations/${photo.variationId}`);
  // Hand back what's needed to undo
  return { ok: true as const, data: { variationId: photo.variationId, path: photo.path, caption: photo.caption } };
}

export async function restoreVariationPhoto(variationId: string, path: string, caption: string | null) {
  await requireUser();
  if (!path.startsWith(`variations/${variationId}/`)) return fail("Can't restore that photo.");
  await db.variationPhoto.create({ data: { variationId, path, caption } });
  revalidatePath(`/variations/${variationId}`);
  return { ok: true as const };
}
