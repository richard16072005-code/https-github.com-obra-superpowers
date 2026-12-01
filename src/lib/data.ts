import "server-only";
import { cache } from "react";
import { db } from "./db";
import { calcProjectFinance, summariseVariations } from "./finance";

/** Company settings (creates the single row with defaults if missing). */
export const getSettings = cache(async () => {
  const existing = await db.companySettings.findUnique({ where: { id: 1 } });
  if (existing) return existing;
  return db.companySettings.create({ data: { id: 1, companyName: "Casava Construction" } });
});

export const getActiveUsers = cache(async () =>
  db.user.findMany({ where: { active: true }, orderBy: { name: "asc" }, select: { id: true, name: true, role: true } })
);

export const getTrades = cache(async () =>
  db.trade.findMany({ where: { deletedAt: null }, orderBy: { businessName: "asc" } })
);

const live = { where: { deletedAt: null } } as const;

/** Everything needed to work out a project's money, with deleted items left out. */
export const projectFinanceInclude = {
  budgetLines: { orderBy: { sortOrder: "asc" as const }, include: { trade: true } },
  costs: live,
  income: live,
  variations: live,
  projectManager: { select: { id: true, name: true } },
};

type ProjectWithMoney = Awaited<ReturnType<typeof loadProjects>>[number];

async function loadProjects(where: object = {}) {
  return db.project.findMany({
    where: { deletedAt: null, ...where },
    include: projectFinanceInclude,
    orderBy: [{ startDate: "asc" }, { name: "asc" }],
  });
}

export function financeFor(p: ProjectWithMoney) {
  return calcProjectFinance({
    project: p,
    lines: p.budgetLines,
    costs: p.costs,
    variations: p.variations,
    income: p.income,
  });
}

/** All projects with their money worked out. */
export const getProjectsWithFinance = cache(async (where: object = {}) => {
  const projects = await loadProjects(where);
  return projects.map((p) => ({ ...p, finance: financeFor(p), variationSummary: summariseVariations(p.variations) }));
});

/** One project with everything (stages, files…) plus its money. */
export const getProject = cache(async (id: string) => {
  const p = await db.project.findFirst({
    where: { id, deletedAt: null },
    include: {
      ...projectFinanceInclude,
      stages: { where: { deletedAt: null }, orderBy: [{ startDate: "asc" }, { sortOrder: "asc" }], include: { trade: true } },
      files: { where: { deletedAt: null }, orderBy: { createdAt: "desc" }, include: { uploadedBy: { select: { name: true } } } },
    },
  });
  if (!p) return null;
  return { ...p, finance: financeFor(p), variationSummary: summariseVariations(p.variations) };
});

export type FullProject = NonNullable<Awaited<ReturnType<typeof getProject>>>;
