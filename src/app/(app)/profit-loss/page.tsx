import Link from "next/link";
import { FileDown, FileSpreadsheet, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { Money, StatCard, profitTone } from "@/components/shared/indicators";
import { PeriodPicker } from "@/components/money/period-picker";
import { BudgetVsActualChart, MonthlyChart, ProfitByProjectChart } from "@/components/money/pnl-charts";
import { loadCompanyPnl, readPeriod } from "@/lib/pnl-data";
import { dateToInput } from "@/lib/dates";
import { formatMoney, formatPercent } from "@/lib/money";

export const metadata = { title: "Profit & Loss · Casava Construction Hub" };

export default async function CompanyPnlPage({ searchParams }: { searchParams: Promise<{ period?: string; at?: string }> }) {
  const sp = await searchParams;
  const { kind, at } = readPeriod(sp);
  const { period, total, rows, months } = await loadCompanyPnl(kind, at);
  const q = `period=${kind}&at=${dateToInput(at)}`;
  const exportButton = (
    <Button asChild size="lg"><a href={`/api/report?scope=company&${q}`} target="_blank" rel="noreferrer"><FileDown /> PDF Report</a></Button>
  );

  if (rows.length === 0)
    return (
      <>
        <PageHeader title="Profit & Loss" description="Money In vs Money Out, for every project and the whole business." />
        <EmptyState icon={TrendingUp} title="Nothing to report yet">
          Once your projects have claims (Money In) and invoices (Money Out), your profit shows here. Add them on each project&apos;s Profit &amp; Loss tab.
        </EmptyState>
      </>
    );

  const active = rows.filter((r) => r.active);
  const withBudget = rows.filter((r) => r.budgetCents > 0 && r.status !== "QUOTED");

  return (
    <>
      <PageHeader title="Profit & Loss" description="Money In vs Money Out, for every project and the whole business. All amounts ex GST." action={exportButton} />
      <PeriodPicker kind={kind} period={period} />

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Money In" value={formatMoney(total.invoicedCents)} sub={`invoiced · ${formatMoney(total.receivedCents)} received`}
          help="Income: claims and invoices raised to clients in this period. 'Received' is payments that came in during the period." />
        <StatCard label="Money Out" value={formatMoney(total.spentCents)} sub="trade invoices, materials, hire"
          help="Costs: invoices dated in this period. Committed costs (quotes accepted, no invoice yet) aren't included until they're invoiced." />
        <StatCard label="Profit" value={formatMoney(total.profitCents)} tone={profitTone(total.profitCents, total.marginBps)} sub="Money In − Money Out" />
        <StatCard label="Margin" value={formatPercent(total.marginBps)} sub="of Money In" help="Profit as a share of Money In. If we invoice $100 and spend $80, the margin is 20%." />
      </div>

      <div className="mb-6 grid gap-6 xl:grid-cols-2">
        <Card>
          <CardTitle>Money In vs Money Out by month</CardTitle>
          <p className="mb-3 text-base text-muted">{kind === "month" ? "The last 6 months." : `Each month of ${period.label}.`}</p>
          <MonthlyChart data={months} />
        </Card>
        <Card>
          <CardTitle>Profit by project</CardTitle>
          <p className="mb-3 text-base text-muted">{period.label}. Faded bars are losses.</p>
          {active.length ? <ProfitByProjectChart data={active.map((r) => ({ name: r.name, profitCents: r.profitCents }))} /> : <p className="text-base text-muted">No money moved on any project in this period.</p>}
        </Card>
      </div>

      <Card className="mb-6">
        <CardTitle>Budget vs actual</CardTitle>
        <p className="mb-3 text-base text-muted">Each job&apos;s total budget (excluding profit margin) against what&apos;s spent or committed so far, across the whole job.</p>
        <BudgetVsActualChart data={withBudget.map((r) => ({ name: r.name, budgetCents: r.budgetCents, usedCents: r.usedCents }))} />
      </Card>

      <Card>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <CardTitle>By project</CardTitle>
          <div className="flex gap-2">
            <Button asChild variant="secondary"><a href={`/api/export?scope=company&${q}&format=xlsx`}><FileSpreadsheet /> Excel</a></Button>
            <Button asChild variant="secondary"><a href={`/api/export?scope=company&${q}&format=csv`}><FileSpreadsheet /> CSV</a></Button>
          </div>
        </div>
        <div className="-mx-5 overflow-x-auto sm:mx-0">
          <table className="w-full min-w-[720px] text-base">
            <thead>
              <tr className="border-b-2 border-line text-left text-sm text-muted">
                <th className="px-5 py-3 font-semibold sm:px-3">Project</th>
                <th className="px-3 py-3 text-right font-semibold">Money In</th>
                <th className="px-3 py-3 text-right font-semibold">Money Out</th>
                <th className="px-3 py-3 text-right font-semibold">Profit</th>
                <th className="px-3 py-3 text-right font-semibold">Margin</th>
                <th className="px-3 py-3 text-right font-semibold">Forecast final profit</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-b border-line transition-colors duration-150 hover:bg-surface">
                  <td className="px-5 py-3 sm:px-3">
                    <Link href={`/projects/${r.id}/profit-loss`} className="flex items-center gap-2 font-semibold hover:text-brand">
                      <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: r.colour }} aria-hidden /> {r.name}
                    </Link>
                  </td>
                  <td className="px-3 py-3 text-right"><Money cents={r.invoicedCents} /></td>
                  <td className="px-3 py-3 text-right"><Money cents={r.spentCents} /></td>
                  <td className="px-3 py-3 text-right font-semibold"><Money cents={r.profitCents} /></td>
                  <td className="px-3 py-3 text-right tabular-nums">{formatPercent(r.marginBps)}</td>
                  <td className="px-3 py-3 text-right"><Money cents={r.forecastProfitCents} /> <span className="text-sm text-muted">({formatPercent(r.forecastMarginBps)})</span></td>
                </tr>
              ))}
              <tr className="font-bold">
                <td className="px-5 py-3 sm:px-3">Total</td>
                <td className="px-3 py-3 text-right"><Money cents={total.invoicedCents} /></td>
                <td className="px-3 py-3 text-right"><Money cents={total.spentCents} /></td>
                <td className="px-3 py-3 text-right"><Money cents={total.profitCents} /></td>
                <td className="px-3 py-3 text-right tabular-nums">{formatPercent(total.marginBps)}</td>
                <td className="px-3 py-3" />
              </tr>
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}
