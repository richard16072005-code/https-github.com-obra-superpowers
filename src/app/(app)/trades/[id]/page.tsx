import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Mail, Pencil, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { DeleteButton } from "@/components/shared/delete-button";
import { InsuranceBadge } from "@/components/trades/insurance-badge";
import { Money, VariationStatusBadge } from "@/components/shared/indicators";
import { Badge } from "@/components/ui/badge";
import { db } from "@/lib/db";
import { categoryLabel, costTypeLabel, variationNumber } from "@/lib/constants";
import { formatDate, today } from "@/lib/dates";

export default async function TradePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const live = { deletedAt: null, project: { deletedAt: null } };
  const t = await db.trade.findFirst({
    where: { id, deletedAt: null },
    include: {
      stages: { where: live, include: { project: true }, orderBy: { startDate: "asc" } },
      budgetLines: { where: { project: { deletedAt: null } }, include: { project: true } },
      costs: { where: live, include: { project: true }, orderBy: { date: "desc" } },
      variations: { where: live, include: { project: true }, orderBy: { raisedAt: "desc" } },
    },
  });
  if (!t) notFound();
  const now = today();

  const section = (title: string, count: number, empty: string, children: React.ReactNode) => (
    <Card>
      <CardTitle>
        {title} <span className="font-semibold text-muted">({count})</span>
      </CardTitle>
      <div className="mt-4">{count === 0 ? <p className="text-base text-muted">{empty}</p> : children}</div>
    </Card>
  );

  return (
    <>
      <Link href="/trades" className="mb-4 inline-flex h-12 items-center gap-2 text-base font-semibold text-muted hover:text-ink">
        <ArrowLeft className="size-5" /> All trades
      </Link>
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-base font-semibold uppercase tracking-wide text-brand">{categoryLabel(t.tradeType)}</p>
          <h1 className="text-3xl font-extrabold sm:text-4xl">{t.businessName}</h1>
          {t.contactName && <p className="mt-1 text-lg text-muted">Contact: {t.contactName}</p>}
          <div className="mt-3">
            <InsuranceBadge expiry={t.insuranceExpiry} />
          </div>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button asChild variant="secondary">
            <Link href={`/trades/${t.id}/edit`}>
              <Pencil /> Edit
            </Link>
          </Button>
          <DeleteButton kind="trade" id={t.id} thing={t.businessName} redirectTo="/trades"
            detail="Their past costs, stages and extra costs stay on your projects." />
        </div>
      </div>

      <div className="mb-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {t.phone && (
          <Button asChild size="lg" className="h-16 text-lg">
            <a href={`tel:${t.phone.replace(/[^\d+]/g, "")}`}>
              <Phone /> Call {t.phone}
            </a>
          </Button>
        )}
        {t.email && (
          <Button asChild variant="secondary" size="lg" className="h-16 min-w-0 text-lg">
            <a href={`mailto:${t.email}`}>
              <Mail /> <span className="truncate">{t.email}</span>
            </a>
          </Button>
        )}
        <div className="flex min-h-16 flex-col justify-center rounded-xl bg-surface px-5">
          <span className="text-sm font-semibold text-muted">ABN</span>
          <span className="text-lg font-bold tabular-nums">{t.abn ?? "Not entered"}</span>
        </div>
        <div className="flex min-h-16 flex-col justify-center rounded-xl bg-surface px-5 py-2">
          <span className="text-sm font-semibold text-muted">Bank details</span>
          {t.bankBsb || t.bankAccountNumber ? (
            <span className="text-base font-bold tabular-nums">
              {t.bankAccountName && <span className="block font-semibold">{t.bankAccountName}</span>}
              BSB {t.bankBsb ?? "?"} · Acc {t.bankAccountNumber ?? "?"}
            </span>
          ) : (
            <span className="text-base text-muted">Not entered (add them under Edit)</span>
          )}
        </div>
      </div>
      {t.notes && <p className="mb-6 rounded-xl bg-surface p-5 text-base">{t.notes}</p>}

      <div className="grid gap-6 lg:grid-cols-2">
        {section("Schedule stages", t.stages.length, "Not booked on any stages.",
          <ul className="divide-y divide-line">
            {t.stages.map((s) => {
              const overdue = !s.completedAt && s.endDate < now;
              return (
                <li key={s.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                  <div>
                    <Link href={`/projects/${s.projectId}/schedule`} className="text-base font-semibold hover:text-brand">{s.name}</Link>
                    <p className="text-sm text-muted">{s.project.name} · {formatDate(s.startDate)} – {formatDate(s.endDate)}</p>
                  </div>
                  {s.completedAt ? <Badge tone="good">Done</Badge> : overdue ? <Badge tone="danger">Overdue</Badge> : <Badge>Booked</Badge>}
                </li>
              );
            })}
          </ul>
        )}
        {section("Extra costs (variations)", t.variations.length, "No extra costs linked to this trade.",
          <ul className="divide-y divide-line">
            {t.variations.map((v) => (
              <li key={v.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <div className="min-w-0">
                  <Link href={`/variations/${v.id}`} className="text-base font-semibold hover:text-brand">
                    {variationNumber(v.number)} · {v.title}
                  </Link>
                  <p className="text-sm text-muted">{v.project.name} · cost <Money cents={v.costCents} /></p>
                </div>
                <VariationStatusBadge status={v.status} />
              </li>
            ))}
          </ul>
        )}
        {section("Budget lines", t.budgetLines.length, "Not set as the trade on any budget line.",
          <ul className="divide-y divide-line">
            {t.budgetLines.map((b) => (
              <li key={b.id} className="flex items-center justify-between gap-2 py-3">
                <Link href={`/projects/${b.projectId}/budget`} className="text-base font-semibold hover:text-brand">
                  {b.project.name}: {categoryLabel(b.category)}
                </Link>
                <Money cents={b.budgetCents} className="font-semibold" />
              </li>
            ))}
          </ul>
        )}
        {section("Costs (Money Out)", t.costs.length, "No costs recorded against this trade.",
          <ul className="divide-y divide-line">
            {t.costs.map((c) => (
              <li key={c.id} className="flex items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="text-base font-semibold">{c.description}</p>
                  <p className="text-sm text-muted">{c.project.name} · {costTypeLabel(c.type)} · {formatDate(c.date)}</p>
                </div>
                <div className="text-right">
                  <Money cents={c.amountCents} className="block font-semibold" />
                  <span className="text-sm text-muted">{c.status === "COMMITTED" ? "Committed" : "Spent"}</span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
