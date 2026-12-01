import "server-only";
import { getProjectsWithFinance } from "./data";
import { companyPnl, chartMonths, monthlySeries } from "./pnl";
import { periodFor, parseDateInput, today, type PeriodKind } from "./dates";

export function readPeriod(sp: { period?: string; at?: string }) {
  const kind: PeriodKind = sp.period === "month" || sp.period === "quarter" ? sp.period : "fy";
  const at = parseDateInput(sp.at ?? "") ?? today();
  return { kind, at, period: periodFor(kind, at) };
}

/** Everything the company P&L page, export and PDF need for one period. */
export async function loadCompanyPnl(kind: PeriodKind, at: Date) {
  const period = periodFor(kind, at);
  const projects = await getProjectsWithFinance();
  const { total, byProject } = companyPnl(projects, period);
  const rows = byProject
    .map((r) => {
      const p = projects.find((x) => x.id === r.id)!;
      return {
        ...r,
        colour: p.colour,
        status: p.status,
        forecastProfitCents: p.finance.forecastProfitCents,
        forecastMarginBps: p.finance.forecastMarginBps,
        budgetCents: p.finance.lines.filter((l) => l.category !== "PROFIT_MARGIN").reduce((a, l) => a + l.budgetCents, 0),
        usedCents: p.finance.spentCents + p.finance.committedCents,
        active: r.invoicedCents !== 0 || r.spentCents !== 0 || r.receivedCents !== 0,
      };
    })
    .sort((a, b) => b.profitCents - a.profitCents);
  const months = monthlySeries(projects, chartMonths(kind, period));
  return { period, total, rows, months };
}
