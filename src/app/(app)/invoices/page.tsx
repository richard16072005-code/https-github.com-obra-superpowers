import Link from "next/link";
import { FileText, Plus, Receipt } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { Money, StatCard } from "@/components/shared/indicators";
import { InvoiceBadge } from "@/components/invoices/invoice-badge";
import { BillsList } from "@/components/invoices/bills-list";
import { db } from "@/lib/db";
import { getSettings, getTrades } from "@/lib/data";
import { addGst, centsToInput, formatMoney, sumCents } from "@/lib/money";
import { calendarMonth, dateToInput, formatDate, inPeriod, overdueText, today } from "@/lib/dates";
import { billBadge, billStatus, invoiceNumber, invoiceStatus, invoiceTotals } from "@/lib/invoicing";
import { cn } from "@/lib/utils";

export const metadata = { title: "Invoices & Bills · Casava Construction Hub" };

export default async function InvoicesPage({ searchParams }: { searchParams: Promise<{ tab?: string; show?: string }> }) {
  const { tab = "invoices", show = "" } = await searchParams;
  const bills = tab === "bills";
  const [settings, trades] = await Promise.all([getSettings(), getTrades()]);
  const gst = settings.gstRateBps;
  const now = today();
  const month = calendarMonth(now);

  const tabs = (
    <nav aria-label="Invoices or bills" className="mb-6 flex rounded-2xl bg-surface p-1.5">
      {[
        { key: "invoices", label: "Invoices", sub: "Money In: what clients owe us", icon: FileText },
        { key: "bills", label: "Bills to Pay", sub: "Money Out: what we owe trades & suppliers", icon: Receipt },
      ].map((t) => (
        <Link key={t.key} href={`/invoices?tab=${t.key}`} aria-current={tab === t.key || (!bills && t.key === "invoices") ? "page" : undefined}
          className={cn("flex min-h-16 flex-1 items-center gap-3 rounded-xl px-4 py-2 transition-colors duration-200",
            (bills ? t.key === "bills" : t.key === "invoices") ? "bg-white shadow-soft" : "hover:bg-white/60")}>
          <t.icon className={cn("size-6 shrink-0", (bills ? t.key === "bills" : t.key === "invoices") ? "text-brand" : "text-muted")} aria-hidden />
          <span>
            <span className="block text-base font-bold">{t.label}</span>
            <span className="hidden text-sm text-muted sm:block">{t.sub}</span>
          </span>
        </Link>
      ))}
    </nav>
  );

  // ------------------------------------------------------------ Bills to pay
  if (bills) {
    const costs = await db.costEntry.findMany({
      where: { deletedAt: null, status: "SPENT", project: { deletedAt: null } },
      include: { project: true, trade: true, budgetLine: true },
      orderBy: [{ dueDate: "asc" }, { date: "asc" }],
    });
    const unpaid = costs.filter((c) => !c.paidDate);
    const inc = (c: { amountCents: number }) => addGst(c.amountCents, gst);
    const overdue = unpaid.filter((c) => billStatus(c, now) === "overdue");
    const soon = unpaid.filter((c) => billStatus(c, now) === "due-soon");
    const paidThisMonth = costs.filter((c) => inPeriod(c.paidDate, month));
    const showPaid = show === "paid";
    const list = showPaid ? [...costs.filter((c) => c.paidDate)].sort((a, b) => b.paidDate!.getTime() - a.paidDate!.getTime()).slice(0, 60) : unpaid;
    const fileUrl = (p: string) => `/api/uploads/${p.split("/").map(encodeURIComponent).join("/")}`;
    const projects = await db.project.findMany({ where: { deletedAt: null }, orderBy: { name: "asc" }, select: { id: true, name: true } });

    return (
      <>
        <PageHeader title="Invoices & Bills" description="Invoices you send clients, and bills you need to pay." />
        {tabs}
        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Still to pay" value={formatMoney(sumCents(unpaid.map(inc)))} sub={`${unpaid.length} ${unpaid.length === 1 ? "bill" : "bills"}, inc GST`} />
          <StatCard label="Overdue" value={formatMoney(sumCents(overdue.map(inc)))} sub={`${overdue.length} past the due date`} tone={overdue.length ? "danger" : undefined} />
          <StatCard label="Due in the next 7 days" value={formatMoney(sumCents(soon.map(inc)))} sub={`${soon.length} ${soon.length === 1 ? "bill" : "bills"}`} tone={soon.length ? "warning" : undefined} />
          <StatCard label="Paid this month" value={formatMoney(sumCents(paidThisMonth.map(inc)))} sub={`${paidThisMonth.length} ${paidThisMonth.length === 1 ? "bill" : "bills"}`} />
        </div>
        <div className="mb-4 flex gap-2">
          {[{ k: "", l: `To pay (${unpaid.length})` }, { k: "paid", l: "Paid" }].map((f) => (
            <Link key={f.k} href={`/invoices?tab=bills${f.k ? `&show=${f.k}` : ""}`} aria-current={show === f.k ? "page" : undefined}
              className={cn("flex h-12 items-center rounded-full border-2 px-5 text-base font-semibold transition-colors duration-200", show === f.k ? "border-ink bg-ink text-white" : "border-line hover:bg-surface")}>
              {f.l}
            </Link>
          ))}
        </div>
        {!showPaid && unpaid.length === 0 && costs.length > 0 && (
          <p className="mb-4 rounded-xl bg-success-soft px-4 py-3 text-base font-semibold text-green-800">All bills are paid ✓</p>
        )}
        <BillsList
          todayInput={dateToInput(now)}
          billTermsDays={settings.billTermsDays}
          projects={projects}
          trades={trades.map((t) => ({ id: t.id, name: t.businessName, type: t.tradeType }))}
          rows={list.map((c) => ({
            id: c.id,
            supplier: c.trade?.businessName ?? c.supplierName ?? "Supplier",
            description: c.description,
            projectName: c.project.name,
            projectColour: c.project.colour,
            invoiceNumber: c.invoiceNumber,
            dateText: formatDate(c.date),
            amountIncCents: inc(c),
            badge: billBadge(c, now),
            paid: !!c.paidDate,
            bank: c.trade?.bankBsb || c.trade?.bankAccountNumber ? `BSB ${c.trade.bankBsb ?? "?"} · Acc ${c.trade.bankAccountNumber ?? "?"}` : null,
            file: c.billFilePath ? { name: c.billFileName ?? "Their invoice", url: fileUrl(c.billFilePath) } : null,
            edit: {
              id: c.id, projectId: c.projectId, category: c.budgetLine?.category ?? "", tradeId: c.tradeId ?? "", type: c.type, status: c.status, description: c.description,
              supplierName: c.supplierName ?? "", invoiceNumber: c.invoiceNumber ?? "", amount: centsToInput(c.amountCents), includesGst: false,
              date: dateToInput(c.date), dueDate: dateToInput(c.dueDate), paid: !!c.paidDate, paidDate: dateToInput(c.paidDate),
            },
          }))}
        />
      </>
    );
  }

  // ------------------------------------------------------------ Invoices
  const invoices = await db.invoice.findMany({
    where: { deletedAt: null, project: { deletedAt: null } },
    include: { project: true, lines: true },
    orderBy: { number: "desc" },
  });
  const rows = invoices.map((i) => ({ ...i, state: invoiceStatus(i, now), totals: invoiceTotals(i.lines, gst) }));
  const owed = rows.filter((r) => r.state === "sent" || r.state === "overdue");
  const overdue = rows.filter((r) => r.state === "overdue");
  const paidThisMonth = rows.filter((r) => r.state === "paid" && inPeriod(r.paidDate, month));
  const drafts = rows.filter((r) => r.state === "draft");
  const filtered = show ? rows.filter((r) => r.state === show) : rows;
  const newInvoice = (
    <Button asChild size="lg"><Link href="/invoices/new"><Plus /> New Invoice</Link></Button>
  );

  return (
    <>
      <PageHeader title="Invoices & Bills" description="Invoices you send clients, and bills you need to pay." action={newInvoice} />
      {tabs}
      {rows.length === 0 ? (
        <EmptyState icon={FileText} title="No invoices yet" action={newInvoice}>
          Click <strong>+ New Invoice</strong> to bill a client for a progress claim or an approved extra cost. You&apos;ll get a branded tax invoice PDF to send them.
        </EmptyState>
      ) : (
        <>
          <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Owed to us" value={formatMoney(sumCents(owed.map((r) => r.totals.totalCents)))} sub={`${owed.length} sent, not paid · inc GST`} />
            <StatCard label="Overdue" value={formatMoney(sumCents(overdue.map((r) => r.totals.totalCents)))} sub={`${overdue.length} past the due date`} tone={overdue.length ? "danger" : undefined} />
            <StatCard label="Paid this month" value={formatMoney(sumCents(paidThisMonth.map((r) => r.totals.totalCents)))} sub={`${paidThisMonth.length} ${paidThisMonth.length === 1 ? "invoice" : "invoices"}`} />
            <StatCard label="Drafts" value={String(drafts.length)} sub="Not sent yet" />
          </div>
          <div className="mb-4 flex flex-wrap gap-2">
            {[{ k: "", l: "All" }, { k: "overdue", l: "Overdue" }, { k: "sent", l: "Sent" }, { k: "draft", l: "Drafts" }, { k: "paid", l: "Paid" }].map((f) => (
              <Link key={f.k} href={`/invoices${f.k ? `?show=${f.k}` : ""}`} aria-current={show === f.k ? "page" : undefined}
                className={cn("flex h-12 items-center rounded-full border-2 px-5 text-base font-semibold transition-colors duration-200", show === f.k ? "border-ink bg-ink text-white" : "border-line hover:bg-surface")}>
                {f.l}
              </Link>
            ))}
          </div>
          {filtered.length === 0 ? (
            <p className="rounded-2xl bg-surface p-8 text-center text-lg text-muted">No invoices here.</p>
          ) : (
            <ul className="space-y-3">
              {filtered.map((r) => (
                <li key={r.id}>
                  <Link href={`/invoices/${r.id}`} className="grid gap-3 rounded-2xl border border-line bg-white p-4 shadow-soft transition-shadow duration-200 hover:shadow-md sm:p-5 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
                    <div className="min-w-0">
                      <p className="flex flex-wrap items-center gap-x-3 text-sm font-semibold text-muted">
                        <span className="font-bold text-brand">{invoiceNumber(r.number)}</span>
                        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full" style={{ background: r.project.colour }} aria-hidden /> {r.project.name}</span>
                      </p>
                      <p className="mt-1 text-lg font-bold">{r.project.clientName}</p>
                      <p className="truncate text-base text-muted">
                        {r.lines[0]?.description}{r.lines.length > 1 ? ` + ${r.lines.length - 1} more` : ""}
                      </p>
                      <p className="text-sm text-muted">Dated {formatDate(r.issueDate)} · due {formatDate(r.dueDate)}{r.paidDate ? ` · paid ${formatDate(r.paidDate)}` : ""}</p>
                    </div>
                    <div className="flex items-center justify-between gap-4 md:flex-col md:items-end">
                      <InvoiceBadge state={r.state} overdueText={r.state === "overdue" ? overdueText(r.dueDate, now) : undefined} />
                      <div className="text-right">
                        <Money cents={r.totals.totalCents} className="block text-xl font-extrabold" />
                        <span className="text-sm text-muted">inc GST</span>
                      </div>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </>
  );
}
