import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, FileDown, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { DeleteButton } from "@/components/shared/delete-button";
import { HelpTip } from "@/components/shared/help-tip";
import { VariationStatusBadge } from "@/components/shared/indicators";
import { VariationProgress } from "@/components/variations/variation-progress";
import { VariationActions } from "@/components/variations/variation-actions";
import { PhotoGallery } from "@/components/variations/photo-gallery";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/data";
import { categoryLabel, variationNumber, variationReasonLabel, whoPaysLabel } from "@/lib/constants";
import { formatDate, formatDateTime } from "@/lib/dates";
import { addGst, formatMoney, formatPercent, gstOn, markupAmount } from "@/lib/money";
import { isEditable } from "@/lib/variation-flow";
import { invoiceNumber } from "@/lib/invoicing";

export default async function VariationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [v, settings] = await Promise.all([
    db.variation.findFirst({
      where: { id, deletedAt: null, project: { deletedAt: null } },
      include: { project: true, budgetLine: true, trade: true, stage: true, raisedBy: true, photos: { orderBy: { createdAt: "asc" } } },
    }),
    getSettings(),
  ]);
  if (!v) notFound();
  const num = variationNumber(v.number);
  const client = v.whoPays === "CLIENT";
  const approved = ["APPROVED", "INVOICED", "PAID"].includes(v.status);
  const line = await db.invoiceLine.findFirst({ where: { variationId: v.id, invoice: { deletedAt: null } }, include: { invoice: true } });

  const row = (label: string, value: React.ReactNode, help?: string, strong?: boolean) => (
    <div className="flex items-baseline justify-between gap-4 py-2.5">
      <dt className="flex items-center gap-1.5 text-base text-muted">{label}{help && <HelpTip>{help}</HelpTip>}</dt>
      <dd className={strong ? "text-lg font-extrabold tabular-nums" : "text-base font-semibold tabular-nums"}>{value}</dd>
    </div>
  );

  return (
    <>
      <Link href={`/projects/${v.projectId}/variations`} className="mb-3 inline-flex h-12 items-center gap-2 text-base font-semibold text-muted hover:text-ink">
        <ArrowLeft className="size-5" /> {v.project.name}: extra costs
      </Link>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-3 text-lg font-bold text-brand">
            {num} <VariationStatusBadge status={v.status} />
          </p>
          <h1 className="mt-1 text-3xl font-extrabold sm:text-4xl">{v.title}</h1>
          <p className="mt-1 text-lg text-muted">
            {v.project.name} · raised {formatDateTime(v.raisedAt)}{v.raisedBy ? ` by ${v.raisedBy.name}` : ""}
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button asChild variant="secondary">
            <a href={`/api/variations/${v.id}/pdf`} target="_blank" rel="noreferrer"><FileDown /> Download PDF Notice</a>
          </Button>
          {isEditable(v.status) && (
            <Button asChild variant="secondary"><Link href={`/variations/${v.id}/edit`}><Pencil /> Edit</Link></Button>
          )}
        </div>
      </div>

      <Card className="mb-6">
        <VariationProgress status={v.status} whoPays={v.whoPays} />
        <div className="mt-6 border-t border-line pt-6">
          <VariationActions
            id={v.id}
            status={v.status}
            whoPays={v.whoPays}
            wasSent={!!v.sentAt}
            pendingDays={approved && v.stage && !v.scheduleApplied && v.extraDays > 0 ? { stageName: v.stage.name, days: v.extraDays } : null}
            invoice={
              line
                ? { onInvoice: { id: line.invoice.id, label: `${invoiceNumber(line.invoice.number)}${line.invoice.status === "DRAFT" ? " (draft)" : ""}` } }
                : client ? { createHref: `/invoices/new?project=${v.projectId}&variation=${v.id}` } : undefined
            }
          />
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="space-y-6">
          <Card>
            <CardTitle>What happened</CardTitle>
            <p className="mt-3 whitespace-pre-line text-base">{v.description}</p>
            <dl className="mt-4 grid gap-3 border-t border-line pt-4 text-base sm:grid-cols-2">
              <div><dt className="text-muted">Why</dt><dd className="font-semibold">{variationReasonLabel(v.reason)}</dd></div>
              <div><dt className="text-muted">Trade</dt><dd className="font-semibold">{v.budgetLine ? categoryLabel(v.budgetLine.category) : "Not set"}{v.trade ? ` · ${v.trade.businessName}` : ""}</dd></div>
              <div><dt className="text-muted">Extra days</dt><dd className="font-semibold">{v.extraDays === 0 ? "None" : `${v.extraDays} ${v.extraDays === 1 ? "day" : "days"}`}{v.stage ? ` (${v.stage.name})` : ""}{v.scheduleApplied ? " · on the schedule ✓" : ""}</dd></div>
              <div><dt className="text-muted">Who pays</dt><dd className="font-semibold">{whoPaysLabel(v.whoPays)}</dd></div>
            </dl>
          </Card>
          <Card>
            <CardTitle>Photos</CardTitle>
            <div className="mt-4">
              <PhotoGallery variationId={v.id} photos={v.photos.map((p) => ({ id: p.id, url: `/api/uploads/${p.path.split("/").map(encodeURIComponent).join("/")}` }))} />
            </div>
          </Card>
        </div>
        <div className="space-y-6">
          <Card>
            <CardTitle>Money</CardTitle>
            <dl className="mt-2 divide-y divide-line">
              {row("Our cost (ex GST)", formatMoney(v.costCents))}
              {client ? (
                <>
                  {row(`Markup (${formatPercent(v.markupBps)})`, formatMoney(markupAmount(v.costCents, v.markupBps)), "Added on top of our cost because the client is paying.")}
                  {row("Price to client (ex GST)", formatMoney(v.priceCents), undefined, true)}
                  {row(`GST (${formatPercent(settings.gstRateBps, 0)})`, formatMoney(gstOn(v.priceCents, settings.gstRateBps)))}
                  {row("Client pays (inc GST)", formatMoney(addGst(v.priceCents, settings.gstRateBps)), undefined, true)}
                </>
              ) : (
                row(v.whoPays === "CONTINGENCY" ? "Comes out of contingency" : "Comes out of profit", formatMoney(v.costCents), "We're covering this cost ourselves, so the client isn't charged.", true)
              )}
            </dl>
          </Card>
          <Card>
            <CardTitle>History</CardTitle>
            <ul className="mt-3 space-y-2 text-base">
              <li>Raised: <strong>{formatDate(v.raisedAt)}</strong></li>
              {v.sentAt && <li>Sent to client: <strong>{formatDate(v.sentAt)}</strong></li>}
              {v.decidedAt && <li>{v.status === "REJECTED" ? "Rejected" : "Approved"}: <strong>{formatDate(v.decidedAt)}</strong></li>}
              {v.invoicedAt && <li>Invoiced: <strong>{formatDate(v.invoicedAt)}</strong></li>}
              {v.paidAt && <li>Paid: <strong>{formatDate(v.paidAt)}</strong></li>}
            </ul>
          </Card>
          <div className="rounded-2xl border-2 border-dashed border-line p-5">
            <p className="mb-3 text-base text-muted">Raised by mistake?</p>
            <DeleteButton kind="variation" id={v.id} thing={num} redirectTo={`/projects/${v.projectId}/variations`}
              detail="It will be removed from the budget, forecast and register. You can undo straight after." />
          </div>
        </div>
      </div>
    </>
  );
}
