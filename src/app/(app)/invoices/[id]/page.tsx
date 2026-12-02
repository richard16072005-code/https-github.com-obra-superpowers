import Link from "next/link";
import { notFound } from "next/navigation";
import { AlertTriangle, ArrowLeft, FileDown, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DeleteButton } from "@/components/shared/delete-button";
import { Logo } from "@/components/shared/logo";
import { InvoiceBadge } from "@/components/invoices/invoice-badge";
import { InvoiceActions } from "@/components/invoices/invoice-actions";
import { getSettings } from "@/lib/data";
import { loadInvoice } from "@/lib/invoice-data";
import { dateToInput, formatDate, overdueText, today } from "@/lib/dates";
import { formatMoney, formatPercent } from "@/lib/money";
import { invoiceNumber, invoiceStatus, invoiceTotals } from "@/lib/invoicing";

export default async function InvoicePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [inv, s] = await Promise.all([loadInvoice(id), getSettings()]);
  if (!inv) notFound();
  const now = today();
  const label = invoiceNumber(inv.number);
  const state = invoiceStatus(inv, now);
  const t = invoiceTotals(inv.lines, s.gstRateBps);
  const missing = [!s.abn && "your ABN", !(s.bankBsb && s.bankAccountNumber) && "your bank details"].filter(Boolean);

  return (
    <>
      <Link href="/invoices" className="mb-3 inline-flex h-12 items-center gap-2 text-base font-semibold text-muted hover:text-ink">
        <ArrowLeft className="size-5" /> All invoices
      </Link>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="flex flex-wrap items-center gap-3 text-lg font-bold text-brand">
            {label} <InvoiceBadge state={state} overdueText={state === "overdue" ? overdueText(inv.dueDate, now) : undefined} />
          </p>
          <h1 className="mt-1 text-3xl font-extrabold sm:text-4xl">{formatMoney(t.totalCents)} <span className="text-xl font-semibold text-muted">inc GST</span></h1>
          <p className="mt-1 text-lg text-muted">
            <Link href={`/projects/${inv.projectId}/profit-loss`} className="hover:text-brand">{inv.project.name}</Link> · {inv.project.clientName}
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button asChild variant="secondary"><a href={`/api/invoices/${inv.id}/pdf`} target="_blank" rel="noreferrer"><FileDown /> Download PDF</a></Button>
          {inv.status !== "PAID" && <Button asChild variant="secondary"><Link href={`/invoices/${inv.id}/edit`}><Pencil /> Edit</Link></Button>}
        </div>
      </div>

      {missing.length > 0 && (
        <p className="mb-6 flex items-start gap-2 rounded-xl bg-warning-soft px-4 py-3 text-base font-semibold text-warning-ink">
          <AlertTriangle className="mt-0.5 size-5 shrink-0" aria-hidden />
          <span>Add {missing.join(" and ")} in <Link href="/settings" className="underline">Settings</Link> before sending. A tax invoice needs your ABN, and clients need to know where to pay.</span>
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        {/* Looks like the PDF */}
        <Card className="p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b-4 border-brand pb-5">
            <Logo className="w-44" />
            <div className="text-right text-sm text-muted">
              <p className="text-base font-bold text-ink">{s.companyName}</p>
              {s.abn && <p>ABN {s.abn}</p>}
              {s.address && <p>{s.address}</p>}
            </div>
          </div>
          <div className="mt-5 flex flex-wrap justify-between gap-4">
            <div>
              <p className="text-2xl font-extrabold">TAX INVOICE</p>
              <p className="text-base text-muted">{label}</p>
            </div>
            <dl className="grid grid-cols-[auto_auto] gap-x-4 text-base">
              <dt className="text-muted">Date</dt><dd className="font-semibold">{formatDate(inv.issueDate)}</dd>
              <dt className="text-muted">Due</dt><dd className="font-semibold">{formatDate(inv.dueDate)}</dd>
            </dl>
          </div>
          <div className="mt-5 rounded-xl bg-surface p-4 text-base">
            <p className="text-sm font-semibold text-muted">Bill to</p>
            <p className="font-semibold">{inv.project.clientName}</p>
            <p className="text-muted">{inv.project.siteAddress} · {inv.project.name}</p>
          </div>
          <table className="mt-5 w-full text-base">
            <thead>
              <tr className="border-b-2 border-line text-left text-sm text-muted"><th className="py-2 font-semibold">Description</th><th className="py-2 text-right font-semibold">Amount (ex GST)</th></tr>
            </thead>
            <tbody>
              {inv.lines.map((l) => (
                <tr key={l.id} className="border-b border-line"><td className="py-3 pr-4">{l.description}</td><td className="py-3 text-right tabular-nums">{formatMoney(l.amountCents)}</td></tr>
              ))}
            </tbody>
          </table>
          <dl className="ml-auto mt-4 max-w-xs space-y-1 text-base">
            <div className="flex justify-between"><dt>Subtotal</dt><dd className="tabular-nums">{formatMoney(t.subtotalCents)}</dd></div>
            <div className="flex justify-between text-muted"><dt>GST ({formatPercent(s.gstRateBps, 0)})</dt><dd className="tabular-nums">{formatMoney(t.gstCents)}</dd></div>
            <div className="flex justify-between border-t-2 border-line pt-2 text-lg font-extrabold"><dt>Total</dt><dd className="tabular-nums">{formatMoney(t.totalCents)}</dd></div>
          </dl>
          {(s.bankBsb || s.bankAccountNumber) && (
            <div className="mt-6 rounded-xl border-2 border-line p-4 text-base">
              <p className="font-bold">How to pay</p>
              <p>{s.bankAccountName ?? s.companyName} · BSB {s.bankBsb} · Account {s.bankAccountNumber}</p>
              <p className="text-muted">Please use {label} as the reference.</p>
            </div>
          )}
          {inv.notes && <p className="mt-4 whitespace-pre-line text-base text-muted">{inv.notes}</p>}
        </Card>

        <div className="space-y-6">
          <Card>
            <InvoiceActions id={inv.id} status={inv.status} label={label} todayInput={dateToInput(now)} />
            <ul className="mt-5 space-y-1 border-t border-line pt-4 text-base">
              <li>Created: <strong>{formatDate(inv.createdAt)}</strong></li>
              {inv.sentAt && <li>Sent: <strong>{formatDate(inv.sentAt)}</strong></li>}
              {inv.paidDate && <li>Paid: <strong>{formatDate(inv.paidDate)}</strong></li>}
            </ul>
          </Card>
          <div className="rounded-2xl border-2 border-dashed border-line p-5">
            <p className="mb-3 text-base text-muted">Made by mistake?</p>
            <DeleteButton kind="invoice" id={inv.id} thing={label} redirectTo="/invoices"
              detail="It will be removed from Money In, and any extra costs on it go back to Approved. You can undo straight after." />
          </div>
        </div>
      </div>
    </>
  );
}
