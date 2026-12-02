import Link from "next/link";
import { AlertTriangle, ArrowDownLeft, ArrowUpRight, CalendarClock, CheckCircle2, FilePlus2, FolderKanban, Plus, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/shared/page-header";
import { HealthLabel, Money, PercentBar, ProjectStatusBadge, StatCard, profitTone } from "@/components/shared/indicators";
import { requireUser } from "@/lib/auth";
import { getProjectsWithFinance, getSettings, getTrades } from "@/lib/data";
import { invoiceNumber } from "@/lib/invoicing";
import { db } from "@/lib/db";
import { buildAlerts } from "@/lib/alerts";
import { ACTIVE_PROJECT_STATUSES, COMING_UP_DAYS } from "@/lib/constants";
import { addDays, calendarMonth, formatDateShort, inPeriod, relativeDays, today } from "@/lib/dates";
import { addGst, formatMoney, formatPercent, sumCents } from "@/lib/money";
import { cn } from "@/lib/utils";

export const metadata = { title: "Home · Casava Construction Hub" };

export default async function HomePage() {
  const user = await requireUser();
  const now = today();
  const month = calendarMonth(now);
  const [projects, trades, stages] = await Promise.all([
    getProjectsWithFinance(),
    getTrades(),
    db.stage.findMany({ where: { deletedAt: null, project: { deletedAt: null } }, include: { project: true, trade: true }, orderBy: { startDate: "asc" } }),
  ]);

  const active = projects.filter((p) => (ACTIVE_PROJECT_STATUSES as string[]).includes(p.status));
  const moneyIn = sumCents(projects.flatMap((p) => p.income).filter((i) => inPeriod(i.datePaid, month)).map((i) => i.amountCents));
  const moneyOut = sumCents(projects.flatMap((p) => p.costs).filter((c) => c.status === "SPENT" && inPeriod(c.date, month)).map((c) => c.amountCents));
  const waiting = projects.flatMap((p) => p.variations).filter((v) => v.status === "SENT");
  const waitingCents = sumCents(waiting.map((v) => v.priceCents));
  const horizon = addDays(now, COMING_UP_DAYS);
  const comingUp = stages.filter((s) => !s.completedAt && s.startDate >= now && s.startDate <= horizon && s.project.status !== "COMPLETE");
  const onNow = stages.filter((s) => !s.completedAt && s.startDate < now && s.endDate >= now);
  const [unpaidBills, sentInvoices, settings] = await Promise.all([
    db.costEntry.findMany({ where: { deletedAt: null, status: "SPENT", paidDate: null, project: { deletedAt: null } }, include: { trade: true } }),
    db.invoice.findMany({ where: { deletedAt: null, status: "SENT", project: { deletedAt: null } }, include: { project: true } }),
    getSettings(),
  ]);
  const alerts = buildAlerts(
    projects.map((p) => ({ id: p.id, name: p.name, status: p.status, forecastProfitCents: p.finance.forecastProfitCents, lines: p.finance.lines })),
    stages.filter((s) => s.project.status !== "COMPLETE").map((s) => ({ name: s.name, projectId: s.projectId, projectName: s.project.name, endDate: s.endDate, done: !!s.completedAt })),
    trades,
    now,
    {
      bills: unpaidBills.map((b) => ({ supplier: b.trade?.businessName ?? b.supplierName ?? "a supplier", dueDate: b.dueDate, paidDate: b.paidDate, amountIncCents: addGst(b.amountCents, settings.gstRateBps) })),
      invoices: sentInvoices.map((i) => ({ id: i.id, label: invoiceNumber(i.number), clientName: i.project.clientName, status: i.status, dueDate: i.dueDate, paidDate: i.paidDate })),
    }
  );
  const firstName = user.name.split(" ")[0];

  const newProject = (
    <Button asChild size="lg"><Link href="/projects/new"><Plus /> New Project</Link></Button>
  );

  return (
    <>
      <PageHeader title={`G'day, ${firstName}`} description={`Here's how the business is tracking today, ${formatDateShort(now)}.`} action={newProject} />

      <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Link href="/projects" className="block rounded-2xl transition-shadow duration-200 hover:shadow-md">
          <StatCard icon={<FolderKanban className="size-5" aria-hidden />} label="Active projects" value={String(active.length)}
            sub={`${projects.filter((p) => p.status === "IN_PROGRESS").length} on site now`} />
        </Link>
        <Link href="/profit-loss?period=month" className="block rounded-2xl transition-shadow duration-200 hover:shadow-md">
          <StatCard icon={<ArrowDownLeft className="size-5" aria-hidden />} label="Money in this month" value={formatMoney(moneyIn)} sub="payments received, ex GST" />
        </Link>
        <Link href="/profit-loss?period=month" className="block rounded-2xl transition-shadow duration-200 hover:shadow-md">
          <StatCard icon={<ArrowUpRight className="size-5" aria-hidden />} label="Money out this month" value={formatMoney(moneyOut)} sub="invoices received, ex GST" />
        </Link>
        <Link href="/variations?status=SENT" className="block rounded-2xl transition-shadow duration-200 hover:shadow-md">
          <StatCard icon={<FilePlus2 className="size-5" aria-hidden />} label="Extra costs awaiting approval" value={String(waiting.length)}
            sub={waiting.length ? `${formatMoney(waitingCents)} waiting on clients` : "Nothing waiting"} tone={waiting.length ? "warning" : undefined} />
        </Link>
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="space-y-6">
          {/* Alerts */}
          <Card>
            <CardTitle>Needs your attention</CardTitle>
            {alerts.length === 0 ? (
              <p className="mt-4 flex items-center gap-2 text-base font-semibold text-green-700">
                <CheckCircle2 className="size-5" aria-hidden /> All good. Nothing needs attention right now.
              </p>
            ) : (
              <ul className="mt-4 space-y-2">
                {alerts.map((a) => (
                  <li key={a.text}>
                    <Link href={a.href}
                      className={cn("flex min-h-12 items-center gap-3 rounded-xl px-4 py-3 text-base font-semibold transition-colors duration-200",
                        a.level === "danger" ? "bg-danger-soft text-red-800 hover:bg-red-100" : "bg-warning-soft text-warning-ink hover:bg-amber-100")}>
                      {a.level === "danger" ? <XCircle className="size-5 shrink-0" aria-hidden /> : <AlertTriangle className="size-5 shrink-0" aria-hidden />}
                      <span className="min-w-0 flex-1">{a.text}</span>
                      <span aria-hidden>→</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          {/* Active projects */}
          <Card>
            <div className="flex items-center justify-between gap-2">
              <CardTitle>Active projects</CardTitle>
              <Link href="/projects" className="text-base font-semibold text-brand hover:underline">All projects</Link>
            </div>
            {active.length === 0 ? (
              <p className="mt-4 text-base text-muted">No active projects. Click <strong>+ New Project</strong> to add a job.</p>
            ) : (
              <ul className="mt-4 divide-y divide-line">
                {active.map((p) => (
                  <li key={p.id}>
                    <Link href={`/projects/${p.id}`} className="-mx-2 grid gap-3 rounded-xl px-2 py-4 transition-colors duration-150 hover:bg-surface md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)] md:items-center">
                      <div className="min-w-0">
                        <p className="flex flex-wrap items-center gap-2 text-base font-bold">
                          <span className="h-3 w-3 rounded-full" style={{ background: p.colour }} aria-hidden /> {p.name}
                        </p>
                        <div className="mt-1"><ProjectStatusBadge status={p.status} /></div>
                      </div>
                      <div>
                        <p className="mb-1 flex justify-between text-sm font-semibold text-muted"><span>Budget used</span><HealthLabel health={p.finance.budgetHealth} /></p>
                        <PercentBar bps={p.finance.budgetUsedBps} health={p.finance.budgetHealth} />
                      </div>
                      <div className="md:text-right">
                        <p className="text-sm font-semibold text-muted">Forecast profit</p>
                        <p className={cn("text-lg font-bold", { good: "text-green-700", warning: "text-warning-ink", danger: "text-danger" }[profitTone(p.finance.forecastProfitCents, p.finance.forecastMarginBps)])}>
                          <Money cents={p.finance.forecastProfitCents} /> <span className="text-sm">({formatPercent(p.finance.forecastMarginBps)})</span>
                        </p>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        {/* Coming up */}
        <Card className="self-start">
          <div className="flex items-center justify-between gap-2">
            <CardTitle>Coming up in the next 14 days</CardTitle>
            <Link href="/calendar" className="text-base font-semibold text-brand hover:underline">Calendar</Link>
          </div>
          {onNow.length > 0 && (
            <>
              <p className="mt-4 text-sm font-bold uppercase tracking-wide text-muted">On site now</p>
              <ul className="mt-2 divide-y divide-line">
                {onNow.map((s) => (
                  <li key={s.id} className="flex items-center gap-3 py-3">
                    <span className="h-10 w-1.5 shrink-0 rounded-full" style={{ background: s.project.colour }} aria-hidden />
                    <div className="min-w-0 flex-1">
                      <p className="text-base font-semibold">{s.name}</p>
                      <p className="text-sm text-muted">{s.project.name}{s.trade ? ` · ${s.trade.businessName}` : ""}</p>
                    </div>
                    <Badge tone="brand">Until {formatDateShort(s.endDate)}</Badge>
                  </li>
                ))}
              </ul>
            </>
          )}
          {comingUp.length === 0 ? (
            <p className="mt-4 text-base text-muted">Nothing starting in the next two weeks.</p>
          ) : (
            <>
              <p className="mt-4 text-sm font-bold uppercase tracking-wide text-muted">Starting soon</p>
              <ul className="mt-2 divide-y divide-line">
                {comingUp.map((s) => (
                  <li key={s.id}>
                    <Link href={`/projects/${s.projectId}/schedule`} className="-mx-2 flex items-center gap-3 rounded-xl px-2 py-3 hover:bg-surface">
                      <span className="grid w-14 shrink-0 place-items-center rounded-xl bg-surface py-1.5 text-center">
                        <CalendarClock className="size-4 text-muted" aria-hidden />
                        <span className="text-sm font-bold">{formatDateShort(s.startDate)}</span>
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-base font-semibold">{s.name}</p>
                        <p className="text-sm text-muted">{s.project.name}{s.trade ? ` · ${s.trade.businessName}` : ""}</p>
                      </div>
                      <span className="whitespace-nowrap text-sm font-semibold text-muted">{relativeDays(s.startDate, now)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          )}
        </Card>
      </div>
    </>
  );
}
