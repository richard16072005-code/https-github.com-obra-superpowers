import { notFound } from "next/navigation";
import { FileDown, FileSpreadsheet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StatCard, profitTone } from "@/components/shared/indicators";
import { MoneyLists } from "@/components/money/money-lists";
import { getProject, getSettings, getTrades } from "@/lib/data";
import { categoryLabel, costTypeLabel, incomeTypeLabel } from "@/lib/constants";
import { dateToInput, formatDate, today } from "@/lib/dates";
import { centsToInput, formatMoney, formatPercent } from "@/lib/money";
import { billBadge, invoiceNumber } from "@/lib/invoicing";
import { db } from "@/lib/db";

export default async function ProjectPnlPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [p, trades, settings] = await Promise.all([getProject(id), getTrades(), getSettings()]);
  if (!p) notFound();
  const now = today();
  const invoices = await db.invoice.findMany({ where: { projectId: id }, select: { id: true, number: true } });
  const invLabel = Object.fromEntries(invoices.map((i) => [i.id, invoiceNumber(i.number)]));
  const fileUrl = (path: string) => `/api/uploads/${path.split("/").map(encodeURIComponent).join("/")}`;
  const f = p.finance;
  const lineCat = Object.fromEntries(p.budgetLines.map((l) => [l.id, l.category]));
  const tradeName = Object.fromEntries(trades.map((t) => [t.id, t.businessName]));

  const costs = [...p.costs].sort((a, b) => b.date.getTime() - a.date.getTime());
  const income = [...p.income].sort((a, b) => b.dateRaised.getTime() - a.dateRaised.getTime());

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-lg text-muted">All amounts ex GST.</p>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="secondary"><a href={`/api/export?scope=project&id=${p.id}&format=xlsx`}><FileSpreadsheet /> Excel</a></Button>
          <Button asChild variant="secondary"><a href={`/api/export?scope=project&id=${p.id}&format=csv`}><FileSpreadsheet /> CSV</a></Button>
          <Button asChild variant="secondary"><a href={`/api/report?scope=project&id=${p.id}`} target="_blank" rel="noreferrer"><FileDown /> PDF Report</a></Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Money In" value={formatMoney(f.invoicedCents)} sub={`${formatMoney(f.receivedCents)} received · ${formatMoney(f.outstandingCents)} still owed`}
          help="Income: progress claims and invoices raised to the client. 'Received' is what they've actually paid." />
        <StatCard label="Money Out" value={formatMoney(f.spentCents)} sub={`+ ${formatMoney(f.committedCents)} committed, not invoiced yet`}
          help="Costs: trade invoices, materials, hire and other costs received so far. Committed costs are quotes accepted or orders placed." />
        <StatCard label="Profit so far" value={formatMoney(f.grossProfitCents)} sub={`${formatPercent(f.grossMarginBps)} margin`}
          tone={f.grossProfitCents < 0 ? "danger" : undefined}
          help="Money In (invoiced) minus Money Out (spent). Margin is profit as a share of Money In." />
        <StatCard label="Forecast final profit" value={formatMoney(f.forecastProfitCents)} sub={`${formatPercent(f.forecastMarginBps)} margin at the end`}
          tone={profitTone(f.forecastProfitCents, f.forecastMarginBps)}
          help="What we expect to make when the job is finished: contract plus approved extra costs, minus actual costs, remaining committed costs and the rest of the budget." />
      </div>

      <MoneyLists
        projectId={p.id}
        todayInput={dateToInput(now)}
        billTermsDays={settings.billTermsDays}
        trades={trades.map((t) => ({ id: t.id, name: t.businessName, type: t.tradeType }))}
        costs={costs.map((c) => ({
          id: c.id,
          text: c.description,
          sub: [formatDate(c.date), c.budgetLineId ? categoryLabel(lineCat[c.budgetLineId]) : "Not on budget", c.tradeId ? tradeName[c.tradeId] : c.supplierName ?? costTypeLabel(c.type), c.invoiceNumber].filter(Boolean).join(" · "),
          amountCents: c.amountCents,
          committed: c.status === "COMMITTED",
          billText: c.status === "SPENT" ? billBadge(c, now).text : null,
          billTone: billBadge(c, now).tone,
          file: c.billFilePath ? { name: c.billFileName ?? "Their invoice", url: fileUrl(c.billFilePath) } : null,
          edit: {
            id: c.id, projectId: p.id, category: c.budgetLineId ? lineCat[c.budgetLineId] ?? "" : "", tradeId: c.tradeId ?? "", type: c.type, status: c.status,
            description: c.description, supplierName: c.supplierName ?? "", invoiceNumber: c.invoiceNumber ?? "", amount: centsToInput(c.amountCents), includesGst: false, date: dateToInput(c.date),
            dueDate: dateToInput(c.dueDate), paid: !!c.paidDate, paidDate: dateToInput(c.paidDate),
          },
        }))}
        income={income.map((i) => ({
          id: i.id,
          text: [i.reference, i.description].filter(Boolean).join(": "),
          sub: `${incomeTypeLabel(i.type)} · raised ${formatDate(i.dateRaised)}`,
          amountCents: i.amountCents,
          paidText: i.datePaid ? `Paid ${formatDate(i.datePaid)}` : null,
          fromVariation: !!i.variationId,
          invoice: i.invoiceId ? { id: i.invoiceId, label: invLabel[i.invoiceId] ?? "invoice" } : null,
          edit: {
            id: i.id, projectId: p.id, type: i.type, reference: i.reference ?? "", description: i.description, amount: centsToInput(i.amountCents), includesGst: false,
            dateRaised: dateToInput(i.dateRaised), paid: !!i.datePaid, datePaid: dateToInput(i.datePaid),
          },
        }))}
      />
    </div>
  );
}
