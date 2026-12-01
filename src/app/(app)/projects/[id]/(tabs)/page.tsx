import Link from "next/link";
import { notFound } from "next/navigation";
import { Mail, Phone } from "lucide-react";
import { Card, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Money, StatCard, HealthLabel, profitTone } from "@/components/shared/indicators";
import { getProject, getSettings } from "@/lib/data";
import { formatDate, formatDateShort, overdueText, relativeDays, today } from "@/lib/dates";
import { addGst, formatMoney, formatPercent } from "@/lib/money";

export default async function ProjectOverview({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [p, settings] = await Promise.all([getProject(id), getSettings()]);
  if (!p) notFound();
  const f = p.finance;
  const v = p.variationSummary;
  const now = today();
  const upcoming = p.stages.filter((s) => !s.completedAt).slice(0, 4);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Contract value"
          value={formatMoney(f.revenueCents)}
          sub={
            f.approvedVariationRevenueCents > 0
              ? `Incl. ${formatMoney(f.approvedVariationRevenueCents)} approved extras · ex GST`
              : `${formatMoney(addGst(f.revenueCents, settings.gstRateBps))} inc GST`
          }
          help="What the client is paying, NOT including GST. Approved extra costs the client pays for are added on top."
        />
        <StatCard
          label="Forecast profit"
          value={formatMoney(f.forecastProfitCents)}
          sub={`${formatPercent(f.forecastMarginBps)} margin`}
          tone={profitTone(f.forecastProfitCents, f.forecastMarginBps)}
          help="What we expect to make when the job is finished. Margin is profit as a share of the contract value."
        />
        <StatCard
          label="Budget used"
          value={formatPercent(f.budgetUsedBps, 0)}
          sub={<HealthLabel health={f.budgetHealth} />}
          help="Money spent plus money committed (quotes accepted, orders placed), as a share of the budget."
        />
        <StatCard
          label="Money in"
          value={formatMoney(f.receivedCents)}
          sub={f.outstandingCents > 0 ? `${formatMoney(f.outstandingCents)} invoiced, not paid yet` : "All invoices paid"}
          help="Payments received from the client so far (ex GST)."
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardTitle>Job details</CardTitle>
          <dl className="mt-4 grid gap-4 text-base sm:grid-cols-2">
            <div>
              <dt className="font-semibold text-muted">Client</dt>
              <dd className="font-semibold">{p.clientName}</dd>
              <dd className="mt-1 flex flex-wrap gap-2">
                {p.clientPhone && (
                  <a href={`tel:${p.clientPhone.replace(/[^\d+]/g, "")}`} className="inline-flex h-11 items-center gap-2 rounded-xl bg-surface px-3 font-semibold hover:bg-line">
                    <Phone className="size-4 text-brand" aria-hidden /> {p.clientPhone}
                  </a>
                )}
                {p.clientEmail && (
                  <a href={`mailto:${p.clientEmail}`} className="inline-flex h-11 items-center gap-2 rounded-xl bg-surface px-3 font-semibold hover:bg-line">
                    <Mail className="size-4 text-brand" aria-hidden /> Email
                  </a>
                )}
              </dd>
            </div>
            <div>
              <dt className="font-semibold text-muted">Project manager</dt>
              <dd className="font-semibold">{p.projectManager?.name ?? "Not assigned"}</dd>
            </div>
            <div>
              <dt className="font-semibold text-muted">Start</dt>
              <dd className="font-semibold">{formatDate(p.startDate) || "Not set"}</dd>
            </div>
            <div>
              <dt className="font-semibold text-muted">Target finish</dt>
              <dd className="font-semibold">{formatDate(p.targetFinishDate) || "Not set"}</dd>
            </div>
          </dl>
          {p.notes && <p className="mt-4 rounded-xl bg-surface p-4 text-base">{p.notes}</p>}
        </Card>

        <Card>
          <div className="flex items-center justify-between gap-2">
            <CardTitle>What&apos;s next on site</CardTitle>
            <Link href={`/projects/${p.id}/schedule`} className="text-base font-semibold text-brand hover:underline">Full schedule</Link>
          </div>
          {upcoming.length === 0 ? (
            <p className="mt-4 text-base text-muted">{p.stages.length ? "Every stage is done." : "No stages yet. Add them on the Schedule tab."}</p>
          ) : (
            <ul className="mt-4 divide-y divide-line">
              {upcoming.map((s) => {
                const overdue = s.endDate < now;
                return (
                  <li key={s.id} className="flex items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="text-base font-semibold">{s.name}</p>
                      <p className="text-sm text-muted">
                        {formatDateShort(s.startDate)} – {formatDate(s.endDate)}
                        {s.trade && ` · ${s.trade.businessName}`}
                      </p>
                    </div>
                    {overdue ? (
                      <Badge tone="danger">{overdueText(s.endDate, now)}</Badge>
                    ) : s.startDate <= now ? (
                      <Badge tone="brand">On now</Badge>
                    ) : (
                      <Badge>Starts {relativeDays(s.startDate, now)}</Badge>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <Card>
          <div className="flex items-center justify-between gap-2">
            <CardTitle>Extra costs</CardTitle>
            <Link href={`/projects/${p.id}/variations`} className="text-base font-semibold text-brand hover:underline">See all</Link>
          </div>
          <dl className="mt-4 grid grid-cols-2 gap-4 text-base">
            <div><dt className="text-muted">Raised</dt><dd className="text-lg font-bold">{v.count}</dd></div>
            <div><dt className="text-muted">Waiting on client</dt><dd className="text-lg font-bold">{v.pendingCount} · <Money cents={v.pendingPriceCents} /></dd></div>
            <div><dt className="text-muted">Approved (price)</dt><dd className="text-lg font-bold"><Money cents={v.approvedPriceCents} /></dd></div>
            <div><dt className="text-muted">Absorbed by us (cost)</dt><dd className="text-lg font-bold"><Money cents={v.absorbedCostCents} /></dd></div>
          </dl>
        </Card>

        <Card>
          <div className="flex items-center justify-between gap-2">
            <CardTitle>Money</CardTitle>
            <Link href={`/projects/${p.id}/profit-loss`} className="text-base font-semibold text-brand hover:underline">Profit &amp; Loss</Link>
          </div>
          <dl className="mt-4 grid grid-cols-2 gap-4 text-base">
            <div><dt className="text-muted">Money in (invoiced)</dt><dd className="text-lg font-bold"><Money cents={f.invoicedCents} /></dd></div>
            <div><dt className="text-muted">Money out (spent)</dt><dd className="text-lg font-bold"><Money cents={f.spentCents} /></dd></div>
            <div><dt className="text-muted">Committed, not invoiced</dt><dd className="text-lg font-bold"><Money cents={f.committedCents} /></dd></div>
            <div><dt className="text-muted">Profit so far</dt><dd className="text-lg font-bold"><Money cents={f.grossProfitCents} /></dd></div>
          </dl>
        </Card>
      </div>
    </div>
  );
}
