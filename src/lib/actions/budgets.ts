"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { fail } from "@/lib/action-result";
import { BUDGET_CATEGORIES } from "@/lib/constants";
import { formatMoney, parseMoney, parsePercent } from "@/lib/money";
import { leftToAllocate, linesToTemplateBps } from "@/lib/budget-rules";

export type BudgetLineInput = { category: string; amount: string; tradeId: string };

export async function saveBudget(projectId: string, lines: BudgetLineInput[]) {
  await requireUser();
  const project = await db.project.findFirst({ where: { id: projectId, deletedAt: null } });
  if (!project) return fail("That project couldn't be found.");

  const errors: Record<string, string> = {};
  const parsed = lines.map((l) => {
    const cents = l.amount.trim() === "" ? 0 : parseMoney(l.amount);
    if (cents === null || cents < 0) errors[l.category] = "Please enter a dollar amount.";
    return { ...l, cents: cents ?? 0 };
  });
  if (parsed.some((l) => !BUDGET_CATEGORIES.some((c) => c.code === l.category))) return fail("Unknown budget category.");
  if (Object.keys(errors).length) return fail("Some amounts aren't valid. Please check the highlighted lines.", errors);

  const left = leftToAllocate(project.contractValueCents, parsed.map((l) => l.cents));
  if (left !== 0) {
    return fail(
      left > 0
        ? `The budget doesn't add up yet: ${formatMoney(left)} is still to allocate.`
        : `The budget is ${formatMoney(-left)} more than the contract value.`
    );
  }

  await db.$transaction(
    parsed.map((l) => {
      const sortOrder = BUDGET_CATEGORIES.findIndex((c) => c.code === l.category);
      return db.budgetLine.upsert({
        where: { projectId_category: { projectId, category: l.category } },
        update: { budgetCents: l.cents, tradeId: l.tradeId || null, sortOrder },
        create: { projectId, category: l.category, budgetCents: l.cents, tradeId: l.tradeId || null, sortOrder },
      });
    })
  );
  revalidatePath("/", "layout");
  return { ok: true as const };
}

// ---------------------------------------------------------------- templates

export type TemplateInput = { id?: string; name: string; description: string; lines: { category: string; percent: string }[] };

export async function saveTemplate(input: TemplateInput) {
  await requireUser();
  if (!input.name.trim()) return fail("Please give the template a name.", { name: "Please give the template a name." });
  const lines = input.lines.map((l) => ({ category: l.category, bps: l.percent.trim() === "" ? 0 : parsePercent(l.percent) }));
  if (lines.some((l) => l.bps === null || l.bps < 0)) return fail("Some percentages aren't valid.");
  const total = lines.reduce((a, l) => a + (l.bps ?? 0), 0);
  if (total !== 10000) return fail(`The percentages add up to ${total / 100}%. They need to add up to exactly 100%.`);

  const data = { name: input.name.trim(), description: input.description.trim() || null };
  const lineData = lines.filter((l) => (l.bps ?? 0) > 0).map((l) => ({ category: l.category, percentBps: l.bps! }));
  if (input.id) {
    await db.$transaction([
      db.templateLine.deleteMany({ where: { templateId: input.id } }),
      db.budgetTemplate.update({ where: { id: input.id }, data: { ...data, lines: { create: lineData } } }),
    ]);
  } else {
    await db.budgetTemplate.create({ data: { ...data, lines: { create: lineData } } });
  }
  revalidatePath("/budgets");
  return { ok: true as const };
}

/** "Save as template" from a project's current budget. */
export async function saveProjectAsTemplate(projectId: string, name: string) {
  await requireUser();
  if (!name.trim()) return fail("Please give the template a name.");
  const lines = await db.budgetLine.findMany({ where: { projectId }, orderBy: { sortOrder: "asc" } });
  if (lines.length === 0 || lines.every((l) => l.budgetCents === 0)) return fail("This project doesn't have a budget yet.");
  const bps = linesToTemplateBps(lines.map((l) => l.budgetCents));
  await db.budgetTemplate.create({
    data: {
      name: name.trim(),
      lines: { create: lines.map((l, i) => ({ category: l.category, percentBps: bps[i] })).filter((l) => l.percentBps > 0) },
    },
  });
  revalidatePath("/budgets");
  return { ok: true as const };
}
