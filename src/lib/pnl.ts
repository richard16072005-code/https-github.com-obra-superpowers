/**
 * Company-wide Profit & Loss for a period. Pure functions (tested in pnl.test.ts).
 *  - Money In (invoiced) = claims/invoices RAISED in the period
 *  - Money In (received) = payments RECEIVED in the period
 *  - Money Out (spent)   = invoices from trades/suppliers DATED in the period (committed costs aren't spent yet)
 *  - Profit              = invoiced − spent (all ex GST)
 */
import { addMonths, calendarMonth, inPeriod, monthsIn, type Period, type PeriodKind } from "./dates";
import { marginBps, sumCents, type Bps, type Cents } from "./money";

export type PnlIncome = { amountCents: Cents; dateRaised: Date; datePaid: Date | null };
export type PnlCost = { amountCents: Cents; date: Date; status: string };
export type PnlProject = { id: string; name: string; income: PnlIncome[]; costs: PnlCost[] };

export type PnlLine = {
  invoicedCents: Cents;
  receivedCents: Cents;
  spentCents: Cents;
  profitCents: Cents;
  marginBps: Bps | null;
};

export function pnlFor(income: PnlIncome[], costs: PnlCost[], p: Period): PnlLine {
  const invoicedCents = sumCents(income.filter((i) => inPeriod(i.dateRaised, p)).map((i) => i.amountCents));
  const receivedCents = sumCents(income.filter((i) => inPeriod(i.datePaid, p)).map((i) => i.amountCents));
  const spentCents = sumCents(costs.filter((c) => c.status === "SPENT" && inPeriod(c.date, p)).map((c) => c.amountCents));
  return { invoicedCents, receivedCents, spentCents, profitCents: invoicedCents - spentCents, marginBps: marginBps(invoicedCents, spentCents) };
}

export function companyPnl(projects: PnlProject[], p: Period) {
  const byProject = projects.map((pr) => ({ id: pr.id, name: pr.name, ...pnlFor(pr.income, pr.costs, p) }));
  const allIncome = projects.flatMap((pr) => pr.income);
  const allCosts = projects.flatMap((pr) => pr.costs);
  return { total: pnlFor(allIncome, allCosts, p), byProject };
}

/** Months to chart: every month of a quarter/financial year; for a single month, the 6 months up to it. */
export function chartMonths(kind: PeriodKind, p: Period): Period[] {
  if (kind !== "month") return monthsIn(p);
  const start = calendarMonth(addMonths(p.start, -5)).start;
  return monthsIn({ start, end: p.end, label: "" });
}

export function monthlySeries(projects: PnlProject[], months: Period[]) {
  const allIncome = projects.flatMap((pr) => pr.income);
  const allCosts = projects.flatMap((pr) => pr.costs);
  return months.map((m) => {
    const l = pnlFor(allIncome, allCosts, m);
    return { label: m.label, start: m.start, invoicedCents: l.invoicedCents, spentCents: l.spentCents, profitCents: l.profitCents };
  });
}
