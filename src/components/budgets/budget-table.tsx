import Link from "next/link";
import { BudgetBar, HealthLabel, Money } from "@/components/shared/indicators";
import { HelpTip } from "@/components/shared/help-tip";
import { categoryLabel } from "@/lib/constants";
import type { BudgetLineResult } from "@/lib/finance";
import { formatMoney, formatPercent } from "@/lib/money";

/** Budgeted vs Committed vs Spent, one row per line, with progress bars. Stacks into cards on small screens. */
export function BudgetTable({
  lines,
  tradeNames,
  projectId,
}: {
  lines: BudgetLineResult[];
  tradeNames: Record<string, string | undefined>;
  projectId: string;
}) {
  const shown = lines.filter((l) => l.budgetCents !== 0 || l.spentCents !== 0 || l.committedCents !== 0 || l.originalCents !== 0);
  return (
    <div>
      <div className="mb-3 hidden grid-cols-[minmax(0,2fr)_repeat(4,minmax(0,1fr))] gap-4 px-5 text-sm font-semibold text-muted lg:grid">
        <span>Trade / category</span>
        <span className="text-right">Budgeted</span>
        <span className="flex items-center justify-end gap-1">Committed <HelpTip>Quotes accepted or orders placed, not invoiced yet.</HelpTip></span>
        <span className="flex items-center justify-end gap-1">Spent <HelpTip>Invoices received.</HelpTip></span>
        <span className="text-right">Left</span>
      </div>
      <ul className="space-y-3">
        {shown.map((l) => {
          const margin = l.category === "PROFIT_MARGIN";
          return (
            <li key={l.id} className="rounded-2xl border border-line bg-white p-4 shadow-soft sm:p-5">
              <div className="grid gap-3 lg:grid-cols-[minmax(0,2fr)_repeat(4,minmax(0,1fr))] lg:items-center lg:gap-4">
                <div className="min-w-0">
                  <p className="text-lg font-bold">{categoryLabel(l.category)}</p>
                  <p className="truncate text-sm text-muted">
                    {margin ? "Our planned profit" : l.category === "CONTINGENCY" ? "Set aside for surprises" : tradeNames[l.id] ?? "No trade picked"}
                  </p>
                </div>
                <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:contents">
                  <div className="lg:text-right">
                    <dt className="text-sm text-muted lg:hidden">Budgeted</dt>
                    <dd className="text-base font-bold"><Money cents={l.budgetCents} /></dd>
                    {l.variationCents !== 0 && (
                      <dd className="text-sm font-semibold text-muted">
                        {l.variationCents > 0 ? `incl. +${formatMoney(l.variationCents)}` : `incl. ${formatMoney(l.variationCents)}`} extra costs
                      </dd>
                    )}
                  </div>
                  {margin ? (
                    <div className="col-span-1 sm:col-span-3 lg:col-span-3 lg:text-right">
                      <HealthLabel health={l.health} text={l.budgetCents < 0 ? "Losing money" : "Protected"} />
                    </div>
                  ) : (
                    <>
                      <div className="lg:text-right">
                        <dt className="text-sm text-muted lg:hidden">Committed</dt>
                        <dd className="text-base font-semibold"><Money cents={l.committedCents} /></dd>
                      </div>
                      <div className="lg:text-right">
                        <dt className="text-sm text-muted lg:hidden">Spent</dt>
                        <dd className="text-base font-semibold"><Money cents={l.spentCents} /></dd>
                      </div>
                      <div className="lg:text-right">
                        <dt className="text-sm text-muted lg:hidden">Left</dt>
                        <dd className="text-base font-bold"><Money cents={l.remainingCents} /></dd>
                      </div>
                    </>
                  )}
                </dl>
              </div>
              {!margin && (
                <div className="mt-3 flex items-center gap-3">
                  <BudgetBar spentCents={l.spentCents} committedCents={l.committedCents} budgetCents={l.budgetCents} health={l.health} className="flex-1" />
                  <span className="w-12 text-right text-sm font-semibold tabular-nums">{formatPercent(l.usedBps, 0)}</span>
                  <span className="hidden w-32 sm:block"><HealthLabel health={l.health} /></span>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <p className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted">
        <span className="flex items-center gap-2"><span className="h-3 w-6 rounded-full bg-success" /> Spent</span>
        <span className="flex items-center gap-2"><span className="h-3 w-6 rounded-full bg-success opacity-40" /> Committed</span>
        <span>Bars turn amber at 80% used and red when over budget.</span>
        <Link href={`/projects/${projectId}/profit-loss`} className="font-semibold text-brand hover:underline">Add costs on the Profit &amp; Loss tab</Link>
      </p>
    </div>
  );
}
