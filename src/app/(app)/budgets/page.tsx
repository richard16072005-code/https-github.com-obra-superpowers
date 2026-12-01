import Link from "next/link";
import { PieChart, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { HealthLabel, Money, PercentBar, ProjectStatusBadge } from "@/components/shared/indicators";
import { getProjectsWithFinance } from "@/lib/data";
import { db } from "@/lib/db";
import { categoryLabel } from "@/lib/constants";
import { formatPercent } from "@/lib/money";

export const metadata = { title: "Budgets · Casava Construction Hub" };

export default async function BudgetsPage() {
  const [projects, templates] = await Promise.all([
    getProjectsWithFinance(),
    db.budgetTemplate.findMany({ where: { deletedAt: null }, include: { lines: true }, orderBy: { name: "asc" } }),
  ]);
  const order = ["IN_PROGRESS", "ON_HOLD", "WON", "QUOTED", "COMPLETE"];
  const sorted = [...projects].sort((a, b) => order.indexOf(a.status) - order.indexOf(b.status));
  const newTemplate = (
    <Button asChild size="lg">
      <Link href="/budgets/templates/new"><Plus /> New Template</Link>
    </Button>
  );

  return (
    <>
      <PageHeader title="Budgets" description="How each job's money is split across the trades, and how much of it is used." action={newTemplate} />

      {projects.length === 0 ? (
        <EmptyState icon={PieChart} title="No projects to budget yet">
          Budgets belong to projects. Add a project first, then you&apos;ll be taken straight to setting up its budget.
        </EmptyState>
      ) : (
        <ul className="space-y-3">
          {sorted.map((p) => {
            const f = p.finance;
            const hasBudget = p.budgetLines.some((l) => l.budgetCents !== 0);
            const worst = f.lines.filter((l) => l.health !== "good" && l.category !== "PROFIT_MARGIN").sort((a, b) => (b.usedBps ?? 0) - (a.usedBps ?? 0))[0];
            return (
              <li key={p.id}>
                <Link href={`/projects/${p.id}/budget`} className="grid gap-3 rounded-2xl border border-line bg-white p-5 shadow-soft transition-shadow duration-200 hover:shadow-md md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,2fr)] md:items-center md:gap-6">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="h-3 w-3 rounded-full" style={{ background: p.colour }} aria-hidden />
                      <span className="text-lg font-bold">{p.name}</span>
                      <ProjectStatusBadge status={p.status} />
                    </div>
                    {worst && (
                      <p className="mt-1 text-sm font-semibold text-muted">
                        {categoryLabel(worst.category)} is at {formatPercent(worst.usedBps, 0)} of budget
                      </p>
                    )}
                  </div>
                  <div>
                    <p className="text-sm text-muted">Budget</p>
                    <p className="text-lg font-bold"><Money cents={f.budgetTotalCents + f.lines.reduce((a, l) => a + l.variationCents, 0)} /></p>
                  </div>
                  {hasBudget ? (
                    <div>
                      <div className="mb-1 flex justify-between text-sm font-semibold text-muted"><span>Used</span><HealthLabel health={f.budgetHealth} /></div>
                      <PercentBar bps={f.budgetUsedBps} health={f.budgetHealth} />
                    </div>
                  ) : (
                    <p className="text-base font-semibold text-brand">Set up budget →</p>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      <Card className="mt-10">
        <CardTitle>Budget templates</CardTitle>
        <p className="mb-4 mt-1 text-base text-muted">Reusable splits for similar jobs. Pick one when setting up a budget, or save a finished budget as a template.</p>
        {templates.length === 0 ? (
          <p className="text-base text-muted">No templates yet. Click <strong>+ New Template</strong> to make one.</p>
        ) : (
          <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {templates.map((t) => {
              const top = [...t.lines].sort((a, b) => b.percentBps - a.percentBps).slice(0, 3);
              return (
                <li key={t.id}>
                  <Link href={`/budgets/templates/${t.id}`} className="block h-full rounded-xl border-2 border-line p-4 transition-colors duration-200 hover:border-muted/40 hover:bg-surface">
                    <p className="text-base font-bold">{t.name}</p>
                    {t.description && <p className="text-sm text-muted">{t.description}</p>}
                    <p className="mt-2 text-sm text-muted">Biggest: {top.map((l) => `${categoryLabel(l.category)} ${formatPercent(l.percentBps, 0)}`).join(", ")}</p>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </>
  );
}
