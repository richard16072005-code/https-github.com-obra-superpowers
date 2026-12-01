import { notFound } from "next/navigation";
import { BudgetEditor } from "@/components/budgets/budget-editor";
import { getProject, getSettings, getTrades } from "@/lib/data";
import { db } from "@/lib/db";
import { BUDGET_CATEGORIES } from "@/lib/constants";
import { centsToInput, formatMoney } from "@/lib/money";

export default async function EditBudgetPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [p, trades, settings, templates] = await Promise.all([
    getProject(id),
    getTrades(),
    getSettings(),
    db.budgetTemplate.findMany({ where: { deletedAt: null }, include: { lines: true }, orderBy: { name: "asc" } }),
  ]);
  if (!p) notFound();
  const isNew = !p.budgetLines.some((l) => l.budgetCents !== 0);
  return (
    <>
      <h2 className="text-2xl font-bold">{isNew ? "Set up the budget" : "Edit the budget"}</h2>
      <p className="mb-6 mt-1 text-lg text-muted">
        Split the contract value of <strong className="text-ink">{formatMoney(p.contractValueCents)}</strong> (ex GST) across the lines below.
        Approved extra costs are added on top automatically, so don&apos;t include them here.
      </p>
      <BudgetEditor
        projectId={p.id}
        contractCents={p.contractValueCents}
        isNew={isNew}
        defaultContingencyBps={settings.defaultContingencyBps}
        templates={templates.map((t) => ({ id: t.id, name: t.name, lines: t.lines }))}
        trades={trades.map((t) => ({ id: t.id, name: t.businessName, type: t.tradeType }))}
        initial={BUDGET_CATEGORIES.map((c) => {
          const line = p.budgetLines.find((l) => l.category === c.code);
          // Default trade: the existing one, or the only trade of that type
          const ofType = trades.filter((t) => t.tradeType === c.code);
          return {
            category: c.code,
            amount: line && line.budgetCents ? centsToInput(line.budgetCents) : "",
            tradeId: line?.tradeId ?? (ofType.length === 1 ? ofType[0].id : ""),
          };
        })}
      />
    </>
  );
}
