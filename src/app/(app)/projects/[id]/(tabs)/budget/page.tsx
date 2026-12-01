import Link from "next/link";
import { notFound } from "next/navigation";
import { PieChart, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/shared/empty-state";
import { StatCard, HealthLabel } from "@/components/shared/indicators";
import { BudgetTable } from "@/components/budgets/budget-table";
import { getProject } from "@/lib/data";
import { formatMoney, formatPercent } from "@/lib/money";

export default async function BudgetPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const p = await getProject(id);
  if (!p) notFound();
  const f = p.finance;
  const hasBudget = p.budgetLines.some((l) => l.budgetCents !== 0);
  const editButton = (
    <Button asChild size="lg">
      <Link href={`/projects/${p.id}/budget/edit`}>
        <Pencil /> {hasBudget ? "Edit Budget" : "Set Up Budget"}
      </Link>
    </Button>
  );

  if (!hasBudget)
    return (
      <EmptyState icon={PieChart} title="No budget yet" action={editButton}>
        Split the contract value ({formatMoney(p.contractValueCents)}) across the trades, with some contingency and your profit margin.
        Start from a template to make it quick.
      </EmptyState>
    );

  const tradeNames = Object.fromEntries(p.budgetLines.map((l) => [l.id, l.trade?.businessName]));
  const contingency = f.lines.find((l) => l.category === "CONTINGENCY");
  const margin = f.lines.find((l) => l.category === "PROFIT_MARGIN");

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="text-lg text-muted">Where the money for this job is meant to go, and how much is used so far.</p>
        {editButton}
      </div>
      {f.leftToAllocateCents !== 0 && (
        <p className="rounded-xl bg-warning-soft px-4 py-3 text-base font-semibold text-warning-ink">
          The budget doesn&apos;t match the contract value: {formatMoney(Math.abs(f.leftToAllocateCents))} {f.leftToAllocateCents > 0 ? "isn't allocated yet" : "too much is allocated"}. Click Edit Budget to fix it.
        </p>
      )}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Budget used" value={formatPercent(f.budgetUsedBps, 0)} sub={<HealthLabel health={f.budgetHealth} />}
          help="Spent plus committed, across every line except profit margin." />
        <StatCard label="Spent + committed" value={formatMoney(f.spentCents + f.committedCents)} sub={`${formatMoney(f.spentCents)} spent so far`} />
        <StatCard label="Contingency left" value={formatMoney(contingency ? contingency.remainingCents : 0)}
          sub={contingency && contingency.variationCents < 0 ? `${formatMoney(-contingency.variationCents)} used on extra costs` : "None used yet"}
          help="Money set aside for surprises. Extra costs we absorb come out of here." />
        <StatCard label="Profit margin line" value={formatMoney(margin?.budgetCents ?? 0)}
          sub={margin && margin.variationCents < 0 ? `${formatMoney(-margin.variationCents)} absorbed from profit` : "As planned"}
          tone={margin && margin.budgetCents < 0 ? "danger" : undefined} />
      </div>
      <BudgetTable lines={f.lines} tradeNames={tradeNames} projectId={p.id} />
    </div>
  );
}
