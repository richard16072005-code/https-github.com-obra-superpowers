"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import Link from "next/link";
import { ArrowRight, CalendarClock, FileText, Check, CircleDollarSign, Receipt, RotateCcw, Send, ThumbsDown, ThumbsUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { applyVariationDays, moveVariation, type ApprovalImpact } from "@/lib/actions/variations";
import { formatMoney } from "@/lib/money";
import { nextSteps, previousStep } from "@/lib/variation-flow";
import { variationStatusLabel } from "@/lib/constants";

const ACTIONS: Record<string, { label: string; icon: React.ReactNode; confirm?: string; danger?: boolean }> = {
  SENT: { label: "Mark as Sent to Client", icon: <Send /> },
  APPROVED: { label: "Client Approved", icon: <ThumbsUp />, confirm: "This updates the budget and forecast profit for the job." },
  REJECTED: { label: "Client Rejected", icon: <ThumbsDown />, confirm: "The extra cost won't be added to the budget or charged.", danger: true },
  INVOICED: { label: "Already Invoiced Elsewhere", icon: <Receipt />, confirm: "We'll add it to Money In for this job as an invoice raised today. (Use Create Invoice instead to make a tax invoice here.)" },
  PAID: { label: "Mark as Paid", icon: <CircleDollarSign />, confirm: "We'll mark the invoice as paid today in Money In." },
};

export function VariationActions({
  id,
  status,
  whoPays,
  wasSent,
  pendingDays,
  invoice,
}: {
  id: string;
  status: string;
  whoPays: string;
  wasSent: boolean;
  /** A stage + days still waiting to be applied to the schedule */
  pendingDays: { stageName: string; days: number } | null;
  /** onInvoice: billed on an app invoice (its steps follow that invoice). create: link to make one. */
  invoice?: { onInvoice?: { id: string; label: string }; createHref?: string };
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState<string | null>(null);
  const [impact, setImpact] = useState<ApprovalImpact | null>(null);
  const locked = !!invoice?.onInvoice;
  const next = locked ? [] : nextSteps(status, whoPays);
  const prev = locked ? null : previousStep(status, whoPays, wasSent);

  // Absorbed extra costs: "Approve" reads better than "Client Approved"
  const labelFor = (to: string) =>
    to === "APPROVED" && whoPays !== "CLIENT" && status === "DRAFT" ? "Approve (we absorb it)" : ACTIONS[to].label;

  async function move(to: string) {
    setBusy(true);
    const res = await moveVariation(id, to);
    setBusy(false);
    setConfirm(null);
    if (!res.ok) return toast.error(res.error);
    toast.success(`Marked as ${variationStatusLabel(to)} ✓`);
    if (res.data.impact) setImpact(res.data.impact);
    router.refresh();
  }

  async function pushDays() {
    setBusy(true);
    const res = await applyVariationDays(id);
    setBusy(false);
    setImpact(null);
    if (!res.ok) return toast.error(res.error);
    toast.success(`Schedule updated: ${res.data.moved} ${res.data.moved === 1 ? "stage" : "stages"} moved ✓`);
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-3">
      {invoice?.onInvoice && (
        <p className="rounded-xl bg-surface px-4 py-3 text-base">
          Billed on <Link href={`/invoices/${invoice.onInvoice.id}`} className="font-bold text-brand hover:underline">{invoice.onInvoice.label}</Link>.
          It becomes Paid when that invoice is paid.
        </p>
      )}
      {invoice?.createHref && status === "APPROVED" && (
        <Button asChild size="lg"><Link href={invoice.createHref}><FileText /> Create Invoice</Link></Button>
      )}
      {next.length > 0 && (
        <div className="flex flex-col gap-3 sm:flex-row">
          {next.map((to, i) => (
            <Button key={to} size="lg" variant={i === 0 && !(to === "INVOICED" && invoice?.createHref) ? (ACTIONS[to].danger ? "danger" : "primary") : "secondary"} disabled={busy}
              onClick={() => (ACTIONS[to].confirm ? setConfirm(to) : move(to))} className="sm:flex-1">
              {ACTIONS[to].icon} {labelFor(to)}
            </Button>
          ))}
        </div>
      )}
      {pendingDays && (
        <Button variant="secondary" size="lg" disabled={busy} onClick={pushDays}>
          <CalendarClock /> Push &quot;{pendingDays.stageName}&quot; out by {pendingDays.days} {pendingDays.days === 1 ? "day" : "days"}
        </Button>
      )}
      {prev && (
        <Button variant="ghost" disabled={busy} onClick={() => move(prev)} className="self-start">
          <RotateCcw /> Undo: back to {variationStatusLabel(prev)}
        </Button>
      )}

      <AlertDialog open={!!confirm} onOpenChange={(o) => !o && setConfirm(null)}>
        <AlertDialogContent>
          <AlertDialogTitle>{confirm && labelFor(confirm)}?</AlertDialogTitle>
          <AlertDialogDescription>{confirm && ACTIONS[confirm].confirm}</AlertDialogDescription>
          <AlertDialogFooter>
            <AlertDialogCancel>Not yet</AlertDialogCancel>
            <AlertDialogAction danger={confirm ? ACTIONS[confirm].danger : false} onClick={() => confirm && move(confirm)}>
              <Check className="size-5" /> Yes
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* What approval changed, and the offer to push the schedule out */}
      <Dialog open={!!impact} onOpenChange={(o) => !o && setImpact(null)}>
        <DialogContent>
          <DialogTitle>Approved ✓</DialogTitle>
          <DialogDescription>Here&apos;s what was updated automatically:</DialogDescription>
          {impact && (
            <div className="mt-5 space-y-4">
              <div className="rounded-xl bg-surface p-4">
                <p className="text-sm font-semibold text-muted">{impact.lineName} budget</p>
                <p className="flex flex-wrap items-center gap-2 text-lg font-bold tabular-nums">
                  {formatMoney(impact.lineBudgetBeforeCents)} <ArrowRight className="size-5 text-muted" /> {formatMoney(impact.lineBudgetAfterCents)}
                </p>
              </div>
              <div className="rounded-xl bg-surface p-4">
                <p className="text-sm font-semibold text-muted">Forecast profit for the job</p>
                <p className="flex flex-wrap items-center gap-2 text-lg font-bold tabular-nums">
                  {formatMoney(impact.forecastBeforeCents)} <ArrowRight className="size-5 text-muted" />
                  <span className={impact.forecastAfterCents < impact.forecastBeforeCents ? "text-danger" : "text-green-700"}>{formatMoney(impact.forecastAfterCents)}</span>
                </p>
              </div>
              {impact.stage ? (
                <div className="rounded-xl border-2 border-brand p-4">
                  <p className="text-base font-semibold">
                    This adds {impact.extraDays} {impact.extraDays === 1 ? "day" : "days"}. Push &quot;{impact.stage.name}&quot; (and the stages after it) out by {impact.extraDays} {impact.extraDays === 1 ? "day" : "days"}?
                  </p>
                  <div className="mt-4 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                    <Button variant="secondary" onClick={() => setImpact(null)}>No, leave the schedule</Button>
                    <Button onClick={pushDays} disabled={busy}><CalendarClock /> Yes, push it out</Button>
                  </div>
                </div>
              ) : (
                <div className="flex justify-end"><Button onClick={() => setImpact(null)}>Done</Button></div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
