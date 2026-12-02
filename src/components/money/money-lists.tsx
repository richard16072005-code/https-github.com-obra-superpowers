"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import Link from "next/link";
import { CheckCircle2, FileText, Paperclip, Pencil, Plus, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { DeleteButton } from "@/components/shared/delete-button";
import { Money } from "@/components/shared/indicators";
import { CostDialog, IncomeDialog } from "./money-forms";
import { markIncomePaid, type CostInput, type IncomeInput } from "@/lib/actions/money";

export type CostRow = {
  id: string; text: string; sub: string; amountCents: number; committed: boolean; edit: CostInput;
  /** Bill state for spent costs: "Paid 5 Sep" / "Due 12 Dec" / "3 days overdue" */
  billText: string | null; billTone: "good" | "warning" | "danger" | "neutral";
  file: { name: string; url: string } | null;
};
export type IncomeRow = {
  id: string; text: string; sub: string; amountCents: number; paidText: string | null; edit: IncomeInput; fromVariation: boolean;
  /** Set when this Money In came from an invoice made in the app; edit it there instead */
  invoice: { id: string; label: string } | null;
};

export function MoneyLists({
  projectId,
  costs,
  income,
  trades,
  todayInput,
  billTermsDays,
}: {
  projectId: string;
  costs: CostRow[];
  income: IncomeRow[];
  trades: { id: string; name: string; type: string }[];
  todayInput: string;
  billTermsDays: number;
}) {
  const router = useRouter();
  const [cost, setCost] = useState<{ key: number; value: CostInput; file: { name: string; url: string } | null } | null>(null);
  const [inc, setInc] = useState<{ key: number; value: IncomeInput } | null>(null);

  const newCost = () =>
    setCost({ key: Date.now(), file: null, value: { projectId, category: "", tradeId: "", type: "TRADE_INVOICE", status: "SPENT", description: "", supplierName: "", invoiceNumber: "", amount: "", includesGst: false, date: todayInput, dueDate: "", paid: false, paidDate: "" } });
  const newIncome = () =>
    setInc({ key: Date.now(), value: { projectId, type: "PROGRESS_CLAIM", reference: "", description: "", amount: "", includesGst: false, dateRaised: todayInput, paid: false, datePaid: "" } });

  async function togglePaid(r: IncomeRow) {
    const res = await markIncomePaid(r.id, !r.paidText);
    if (res.ok) {
      toast.success(r.paidText ? "Marked as not paid" : "Marked as paid today ✓");
      router.refresh();
    }
  }

  return (
    <>
      <div className="flex flex-wrap gap-3">
        <Button size="lg" onClick={newCost}><Plus /> Add Money Out</Button>
        <Button size="lg" variant="secondary" onClick={newIncome}><Plus /> Add Money In</Button>
        <Button asChild size="lg" variant="ghost"><Link href={`/invoices/new?project=${projectId}`}><FileText /> Create Invoice</Link></Button>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardTitle>Money In <span className="font-semibold text-muted">(claims and invoices to the client)</span></CardTitle>
          {income.length === 0 ? (
            <p className="mt-4 text-base text-muted">Nothing yet. Click <strong>+ Add Money In</strong> when you send the client a claim or invoice.</p>
          ) : (
            <ul className="mt-3 divide-y divide-line">
              {income.map((r) => (
                <li key={r.id} className="flex flex-wrap items-center gap-3 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-base font-semibold">{r.text}</p>
                    <p className="text-sm text-muted">{r.sub}</p>
                  </div>
                  <div className="text-right">
                    <Money cents={r.amountCents} className="block text-base font-bold" />
                    {r.paidText ? <Badge tone="good">{r.paidText}</Badge> : <Badge tone="warning">Not paid yet</Badge>}
                  </div>
                  <div className="flex">
                    <Button variant="ghost" size="icon" aria-label={r.paidText ? `Mark ${r.text} as not paid` : `Mark ${r.text} as paid today`} onClick={() => togglePaid(r)}>
                      {r.paidText ? <RotateCcw className="text-muted" /> : <CheckCircle2 className="text-success" />}
                    </Button>
                    {r.invoice ? (
                      <Button asChild variant="ghost" size="icon" aria-label={`Open ${r.invoice.label}`}>
                        <Link href={`/invoices/${r.invoice.id}`}><FileText className="text-muted" /></Link>
                      </Button>
                    ) : (
                      <>
                        <Button variant="ghost" size="icon" aria-label={`Edit ${r.text}`} onClick={() => setInc({ key: Date.now(), value: r.edit })}><Pencil className="text-muted" /></Button>
                        <DeleteButton kind="income" id={r.id} thing={r.text} iconOnly />
                      </>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card>
          <CardTitle>Money Out <span className="font-semibold text-muted">(trades, materials, hire)</span></CardTitle>
          {costs.length === 0 ? (
            <p className="mt-4 text-base text-muted">Nothing yet. Click <strong>+ Add Money Out</strong> when an invoice comes in or you accept a quote.</p>
          ) : (
            <ul className="mt-3 divide-y divide-line">
              {costs.map((r) => (
                <li key={r.id} className="flex flex-wrap items-center gap-3 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-base font-semibold">{r.text}</p>
                    <p className="text-sm text-muted">{r.sub}</p>
                    {r.file && (
                      <a href={r.file.url} target="_blank" rel="noreferrer" className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold text-brand hover:underline">
                        <Paperclip className="size-4" aria-hidden /> {r.file.name}
                      </a>
                    )}
                  </div>
                  <div className="text-right">
                    <Money cents={r.amountCents} className="block text-base font-bold" />
                    {r.committed ? <Badge tone="info">Committed</Badge> : r.billText ? <Badge tone={r.billTone}>{r.billText}</Badge> : <Badge>Spent</Badge>}
                  </div>
                  <div className="flex">
                    <Button variant="ghost" size="icon" aria-label={`Edit ${r.text}`} onClick={() => setCost({ key: Date.now(), value: r.edit, file: r.file })}><Pencil className="text-muted" /></Button>
                    <DeleteButton kind="cost" id={r.id} thing={r.text} iconOnly />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <CostDialog key={cost?.key ?? "none-c"} value={cost?.value ?? null} existingFile={cost?.file ?? null} billTermsDays={billTermsDays} onClose={() => setCost(null)} trades={trades} />
      <IncomeDialog key={inc?.key ?? "none-i"} value={inc?.value ?? null} onClose={() => setInc(null)} />
    </>
  );
}
