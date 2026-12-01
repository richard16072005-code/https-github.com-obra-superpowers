import "server-only";
import { getProjectsWithFinance, getTrades } from "./data";
import { db } from "./db";
import { formatDateShort } from "./dates";
import type { WizardProject } from "@/components/variations/variation-wizard";

/** Projects (with stages and contingency left) and trades for the extra-cost wizard. */
export async function wizardData() {
  const [projects, trades] = await Promise.all([getProjectsWithFinance(), getTrades()]);
  const stages = await db.stage.findMany({ where: { deletedAt: null, completedAt: null }, orderBy: { startDate: "asc" } });
  const order = ["IN_PROGRESS", "WON", "ON_HOLD", "QUOTED", "COMPLETE"];
  const wizardProjects: WizardProject[] = [...projects]
    .sort((a, b) => order.indexOf(a.status) - order.indexOf(b.status))
    .map((p) => ({
      id: p.id,
      name: p.name,
      contingencyLeftCents: p.finance.lines.find((l) => l.category === "CONTINGENCY")?.remainingCents ?? 0,
      stages: stages.filter((s) => s.projectId === p.id).map((s) => ({ id: s.id, name: s.name, when: `${formatDateShort(s.startDate)} – ${formatDateShort(s.endDate)}` })),
    }));
  return { projects: wizardProjects, trades: trades.map((t) => ({ id: t.id, name: t.businessName, type: t.tradeType })) };
}
