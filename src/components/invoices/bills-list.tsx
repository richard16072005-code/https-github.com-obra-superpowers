"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { CheckCircle2, Landmark, Paperclip, Pencil, Plus, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Money } from "@/components/shared/indicators";
import { CostDialog } from "@/components/money/money-forms";
import { markBillPaid, type CostInput } from "@/lib/actions/money";
import { cn } from "@/lib/utils";

export type BillRow = {
  id: string;
  supplier: string;
  description: string;
  projectName: string;
  projectColour: string;
  invoiceNumber: string | null;
  dateText: string;
  amountIncCents: number;
  badge: { text: string; tone: "good" | "warning" | "danger" | "neutral" };
  paid: boolean;
  bank: string | null;
  file: { name: string; url: string } | null;
  edit: CostInput;
};

export function BillsList({
  rows,
  projects,
  trades,
  todayInput,
  billTermsDays,
}: {
  rows: BillRow[];
  projects: { id: string; name: string }[];
  trades: { id: string; name: string; type: string }[];
  todayInput: string;
  billTermsDays: number;
}) {
  const router = useRouter();
  const [dialog, setDialog] = useState<{ key: number; value: CostInput; file: BillRow["file"] } | null>(null);

  async function togglePaid(r: BillRow) {
    const res = await markBillPaid(r.id, !r.paid);
    if (!res.ok) return;
    router.refresh();
    toast.success(r.paid ? `${r.supplier} marked as not paid` : `${r.supplier} marked as paid ✓`, {
      duration: 8000,
      action: r.paid ? undefined : { label: "Undo", onClick: async () => { await markBillPaid(r.id, false); router.refresh(); } },
    });
  }

  const addBill = () =>
    setDialog({
      key: Date.now(), file: null,
      value: { projectId: "", category: "", tradeId: "", type: "TRADE_INVOICE", status: "SPENT", description: "", supplierName: "", invoiceNumber: "", amount: "", includesGst: true, date: todayInput, dueDate: "", paid: false, paidDate: "" },
    });

  return (
    <>
      <Button size="lg" onClick={addBill} className="mb-5"><Plus /> Add a Bill</Button>
      {rows.length === 0 ? (
        <p className="rounded-2xl bg-surface p-8 text-center text-lg text-muted">Nothing here.</p>
      ) : (
        <ul className="space-y-3">
          {rows.map((r) => (
            <li key={r.id} className={cn("rounded-2xl border bg-white p-4 shadow-soft sm:p-5", r.badge.tone === "danger" ? "border-danger/40" : "border-line")}>
              <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_auto] md:items-start">
                <div className="min-w-0">
                  <p className="text-lg font-bold">{r.supplier}</p>
                  <p className="text-base">{r.description}{r.invoiceNumber ? <span className="text-muted"> · {r.invoiceNumber}</span> : null}</p>
                  <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
                    <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full" style={{ background: r.projectColour }} aria-hidden /> {r.projectName}</span>
                    <span>Invoice date {r.dateText}</span>
                  </p>
                  {r.bank && !r.paid && (
                    <p className="mt-2 inline-flex items-center gap-2 rounded-lg bg-surface px-3 py-1.5 text-sm font-semibold tabular-nums">
                      <Landmark className="size-4 text-muted" aria-hidden /> {r.bank}
                    </p>
                  )}
                  {r.file && (
                    <a href={r.file.url} target="_blank" rel="noreferrer" className="mt-2 flex items-center gap-1.5 text-sm font-semibold text-brand hover:underline">
                      <Paperclip className="size-4" aria-hidden /> {r.file.name}
                    </a>
                  )}
                </div>
                <div className="flex items-center justify-between gap-3 md:flex-col md:items-end">
                  <div className="text-right">
                    <Money cents={r.amountIncCents} className="block text-xl font-extrabold" />
                    <span className="text-sm text-muted">inc GST</span>
                  </div>
                  <Badge tone={r.badge.tone}>{r.badge.text}</Badge>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap gap-2 border-t border-line pt-3">
                {r.paid ? (
                  <Button variant="ghost" onClick={() => togglePaid(r)}><RotateCcw /> Mark as Not Paid</Button>
                ) : (
                  <Button variant="secondary" onClick={() => togglePaid(r)}><CheckCircle2 className="text-success" /> Mark as Paid</Button>
                )}
                <Button variant="secondary" onClick={() => setDialog({ key: Date.now(), value: r.edit, file: r.file })}><Pencil /> Edit</Button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <CostDialog key={dialog?.key ?? "none"} value={dialog?.value ?? null} existingFile={dialog?.file ?? null}
        projects={dialog && !dialog.value.id ? projects : undefined} billTermsDays={billTermsDays} trades={trades} onClose={() => setDialog(null)} />
    </>
  );
}
