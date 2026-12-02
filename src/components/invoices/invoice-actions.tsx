"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { CircleDollarSign, RotateCcw, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Field } from "@/components/forms/field";
import { setInvoiceStatus } from "@/lib/actions/invoices";

export function InvoiceActions({ id, status, todayInput, label }: { id: string; status: string; todayInput: string; label: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [paying, setPaying] = useState(false);
  const [paidDate, setPaidDate] = useState(todayInput);

  async function go(to: "DRAFT" | "SENT" | "PAID", msg: string, date?: string) {
    setBusy(true);
    const res = await setInvoiceStatus(id, to, date);
    setBusy(false);
    setPaying(false);
    if (!res.ok) return toast.error(res.error);
    toast.success(msg);
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-3">
      {status === "DRAFT" && (
        <Button size="lg" disabled={busy} onClick={() => go("SENT", `${label} marked as sent ✓ It's now in Money In.`)}>
          <Send /> Mark as Sent to Client
        </Button>
      )}
      {status === "SENT" && (
        <Button size="lg" disabled={busy} onClick={() => setPaying(true)}>
          <CircleDollarSign /> Client Has Paid
        </Button>
      )}
      {status === "SENT" && (
        <Button variant="ghost" className="self-start" disabled={busy} onClick={() => go("DRAFT", `${label} is a draft again`)}>
          <RotateCcw /> Undo: back to Draft
        </Button>
      )}
      {status === "PAID" && (
        <Button variant="ghost" className="self-start" disabled={busy} onClick={() => go("SENT", `${label} marked as not paid`)}>
          <RotateCcw /> Undo: mark as not paid
        </Button>
      )}
      <Dialog open={paying} onOpenChange={setPaying}>
        <DialogContent>
          <DialogTitle>When did they pay?</DialogTitle>
          <DialogDescription>This marks {label} as paid in Money In and Profit &amp; Loss.</DialogDescription>
          <form className="mt-5 space-y-5" onSubmit={(e) => { e.preventDefault(); go("PAID", `${label} marked as paid ✓`, paidDate); }}>
            <Field label="Date paid" htmlFor="invPaid">
              <Input id="invPaid" type="date" value={paidDate} onChange={(e) => setPaidDate(e.target.value)} className="max-w-xs" />
            </Field>
            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <Button type="button" variant="secondary" onClick={() => setPaying(false)}>Cancel</Button>
              <Button type="submit" disabled={busy}><CircleDollarSign /> Mark as Paid</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
