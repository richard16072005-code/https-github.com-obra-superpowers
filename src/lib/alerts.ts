/**
 * Plain-English alerts for the Home page. Pure function, tested in alerts.test.ts.
 *  - Budget lines at 90%+ on live jobs (amber), or over 100% (red)
 *  - Jobs forecast to make a loss (red)
 *  - Overdue stages (red)
 *  - Trade insurance expired (red) or expiring within 30 days (amber)
 */
import { categoryLabel } from "./constants";
import { daysBetween } from "./dates";
import { insuranceStatus } from "./insurance";
import { formatMoney, type Bps, type Cents } from "./money";

export const HOME_ALERT_BPS = 9000;

export type Alert = { level: "danger" | "warning"; text: string; href: string };

type AlertProject = {
  id: string;
  name: string;
  status: string;
  forecastProfitCents: Cents;
  lines: { category: string; usedBps: Bps | null; budgetCents: Cents; spentCents: Cents; committedCents: Cents }[];
};
type AlertStage = { name: string; projectId: string; projectName: string; endDate: Date; done: boolean };
type AlertTrade = { id: string; businessName: string; insuranceExpiry: Date | null };

const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;
const LIVE = ["WON", "IN_PROGRESS", "ON_HOLD"];

type AlertMoney = {
  bills?: { supplier: string; dueDate: Date | null; paidDate: Date | null; amountIncCents: Cents }[];
  invoices?: { id: string; label: string; clientName: string; status: string; dueDate: Date; paidDate: Date | null }[];
};

export function buildAlerts(projects: AlertProject[], stages: AlertStage[], trades: AlertTrade[], today: Date, money: AlertMoney = {}): Alert[] {
  const alerts: Alert[] = [];

  for (const p of projects.filter((x) => LIVE.includes(x.status))) {
    if (p.forecastProfitCents < 0) alerts.push({ level: "danger", text: `${p.name} is forecast to make a loss`, href: `/projects/${p.id}/profit-loss` });
    for (const l of p.lines) {
      if (l.category === "PROFIT_MARGIN") continue;
      const used = l.spentCents + l.committedCents;
      if (l.budgetCents <= 0) {
        if (used > 0 && l.category !== "CONTINGENCY") alerts.push({ level: "danger", text: `${categoryLabel(l.category)} on ${p.name} has costs but no budget`, href: `/projects/${p.id}/budget` });
        continue;
      }
      if (l.usedBps === null) continue;
      const pct = Math.round(l.usedBps / 100);
      if (l.usedBps > 10000) alerts.push({ level: "danger", text: `${categoryLabel(l.category)} on ${p.name} is over budget (${pct}%)`, href: `/projects/${p.id}/budget` });
      else if (l.usedBps >= HOME_ALERT_BPS) alerts.push({ level: "warning", text: `${categoryLabel(l.category)} on ${p.name} is ${pct}% of budget`, href: `/projects/${p.id}/budget` });
    }
  }

  for (const s of stages) {
    if (s.done || s.endDate >= today) continue;
    const days = daysBetween(s.endDate, today);
    alerts.push({ level: "danger", text: `${s.name} on ${s.projectName} is ${plural(days, "day")} overdue`, href: `/projects/${s.projectId}/schedule` });
  }

  for (const t of trades) {
    const { state, days } = insuranceStatus(t.insuranceExpiry, today);
    if (state === "expired") alerts.push({ level: "danger", text: `${t.businessName}'s insurance expired ${plural(-days!, "day")} ago`, href: `/trades/${t.id}` });
    if (state === "soon")
      alerts.push({ level: "warning", text: days === 0 ? `${t.businessName}'s insurance expires today` : `${t.businessName}'s insurance expires in ${plural(days!, "day")}`, href: `/trades/${t.id}` });
  }

  for (const b of money.bills ?? []) {
    if (b.paidDate || !b.dueDate || b.dueDate >= today) continue;
    alerts.push({ level: "danger", text: `Bill from ${b.supplier} (${formatMoney(b.amountIncCents)}) is ${plural(daysBetween(b.dueDate, today), "day")} overdue`, href: "/invoices?tab=bills" });
  }
  for (const i of money.invoices ?? []) {
    if (i.status !== "SENT" || i.paidDate || i.dueDate >= today) continue;
    alerts.push({ level: "danger", text: `${i.label} to ${i.clientName} is ${plural(daysBetween(i.dueDate, today), "day")} overdue`, href: `/invoices/${i.id}` });
  }

  return alerts.sort((a, b) => (a.level === b.level ? 0 : a.level === "danger" ? -1 : 1));
}
