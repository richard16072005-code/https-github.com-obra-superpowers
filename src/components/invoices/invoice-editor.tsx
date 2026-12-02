"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Check, Plus, Send, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { NativeSelect } from "@/components/ui/native-select";
import { Field, MoreDetails } from "@/components/forms/field";
import { MoneyInput } from "@/components/forms/money-input";
import { HelpTip } from "@/components/shared/help-tip";
import { addDays, dateToInput, parseDateInput } from "@/lib/dates";
import { centsToInput, formatMoney, formatPercent, parseMoney, shareBps } from "@/lib/money";
import { invoiceTotals } from "@/lib/invoicing";
import { saveInvoice, type InvoiceInput } from "@/lib/actions/invoices";

export type EditorProject = {
  id: string;
  name: string;
  clientName: string;
  siteAddress: string;
  contractCents: number;
  invoicedCents: number;
  extras: { id: string; label: string; priceCents: number }[];
};

export function InvoiceEditor({
  projects,
  initial,
  termsDays,
  gstBps,
  editingStatus,
}: {
  projects: EditorProject[];
  initial: InvoiceInput;
  termsDays: number;
  gstBps: number;
  /** DRAFT / SENT when editing an existing invoice */
  editingStatus?: string;
}) {
  const router = useRouter();
  const [v, setV] = useState<InvoiceInput>(initial);
  const [dueTouched, setDueTouched] = useState(!!initial.id);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const project = projects.find((p) => p.id === v.projectId);

  const parsed = v.lines.map((l) => parseMoney(l.amount));
  const totals = invoiceTotals(parsed.map((c) => ({ amountCents: c ?? 0 })), gstBps);
  const setLine = (i: number, patch: Partial<InvoiceInput["lines"][number]>) =>
    setV({ ...v, lines: v.lines.map((l, j) => (j === i ? { ...l, ...patch } : l)) });
  const onInvoice = new Set(v.lines.map((l) => l.variationId).filter(Boolean));
  const extrasLeft = project?.extras.filter((x) => !onInvoice.has(x.id)) ?? [];

  function setIssue(issueDate: string) {
    const d = parseDateInput(issueDate);
    setV({ ...v, issueDate, dueDate: !dueTouched && d ? dateToInput(addDays(d, termsDays)) : v.dueDate });
  }

  async function save(send: boolean) {
    setSaving(true);
    const res = await saveInvoice({ ...v, send });
    setSaving(false);
    if (!res.ok) {
      setErrors(res.fieldErrors ?? {});
      return toast.error(res.error);
    }
    toast.success(send ? "Invoice saved and marked as sent ✓" : "Invoice saved ✓");
    router.push(`/invoices/${res.data.id}`);
    router.refresh();
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6 pb-8">
      <div className="space-y-5 rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-7">
        <Field label="Project" htmlFor="invProject" error={errors.projectId}>
          <NativeSelect id="invProject" value={v.projectId} disabled={!!initial.id}
            onChange={(e) => setV({ ...v, projectId: e.target.value, lines: v.lines.filter((l) => !l.variationId) })}>
            <option value="">Choose a project…</option>
            {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </NativeSelect>
        </Field>
        {project && (
          <div className="grid gap-3 rounded-xl bg-surface p-4 text-base sm:grid-cols-2">
            <div>
              <p className="text-sm font-semibold text-muted">Bill to</p>
              <p className="font-semibold">{project.clientName}</p>
              <p className="text-muted">{project.siteAddress}</p>
            </div>
            <div>
              <p className="text-sm font-semibold text-muted">Claimed so far (ex GST)</p>
              <p className="font-semibold">
                {formatMoney(project.invoicedCents)} of {formatMoney(project.contractCents)}{" "}
                <span className="text-muted">({formatPercent(shareBps(project.invoicedCents, project.contractCents), 0)})</span>
              </p>
              <p className="text-muted">{formatMoney(Math.max(project.contractCents - project.invoicedCents, 0))} left to claim</p>
            </div>
          </div>
        )}
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Invoice date" htmlFor="invIssue" error={errors.issueDate}>
            <Input id="invIssue" type="date" value={v.issueDate} onChange={(e) => setIssue(e.target.value)} />
          </Field>
          <Field label="Due date" htmlFor="invDue" error={errors.dueDate} hint={dueTouched ? undefined : `${termsDays} days after the invoice date (change in Settings).`}>
            <Input id="invDue" type="date" value={v.dueDate} onChange={(e) => { setDueTouched(true); setV({ ...v, dueDate: e.target.value }); }} />
          </Field>
        </div>
      </div>

      <div className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-7">
        <h2 className="flex items-center gap-2 text-lg font-bold">
          What you&apos;re charging for
          <HelpTip>Enter each amount WITHOUT GST. GST is added once at the bottom.</HelpTip>
        </h2>
        <p className="mb-4 text-base text-muted">Amounts ex GST.</p>
        <ul className="space-y-3">
          {v.lines.map((l, i) => (
            <li key={i} className="grid gap-2 rounded-xl border-2 border-line p-3 sm:grid-cols-[minmax(0,1fr)_12rem_auto] sm:items-start">
              <div>
                <label htmlFor={`ld-${i}`} className="sr-only">Line {i + 1} description</label>
                <Input id={`ld-${i}`} value={l.description} onChange={(e) => setLine(i, { description: e.target.value })}
                  placeholder={i === 0 ? "e.g. Progress claim 4: lock-up stage (20%)" : "e.g. Extra power points"}
                  aria-invalid={!!errors[`line${i}`]} readOnly={!!l.variationId} className={l.variationId ? "bg-surface" : undefined} />
                {l.variationId && <p className="mt-1 text-sm font-semibold text-brand">Approved extra cost</p>}
              </div>
              <div>
                <label htmlFor={`la-${i}`} className="sr-only">Line {i + 1} amount</label>
                <MoneyInput id={`la-${i}`} value={l.amount} onChange={(amount) => setLine(i, { amount })} placeholder="0.00" invalid={!!errors[`line${i}`]} />
              </div>
              <Button type="button" variant="ghost" size="icon" aria-label={`Remove line ${i + 1}`} disabled={v.lines.length === 1}
                onClick={() => setV({ ...v, lines: v.lines.filter((_, j) => j !== i) })}>
                <Trash2 className="text-muted" />
              </Button>
            </li>
          ))}
        </ul>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button type="button" variant="secondary" onClick={() => setV({ ...v, lines: [...v.lines, { description: "", amount: "", variationId: "" }] })}>
            <Plus /> Add a Line
          </Button>
        </div>
        {extrasLeft.length > 0 && (
          <div className="mt-5 rounded-xl bg-brand-soft p-4">
            <p className="text-base font-bold">Approved extra costs not invoiced yet</p>
            <ul className="mt-2 space-y-2">
              {extrasLeft.map((x) => (
                <li key={x.id} className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-base">{x.label} · <strong className="tabular-nums">{formatMoney(x.priceCents)}</strong></span>
                  <Button type="button" variant="secondary" onClick={() => {
                    const lines = v.lines.length === 1 && !v.lines[0].description && !v.lines[0].amount ? [] : v.lines;
                    setV({ ...v, lines: [...lines, { description: x.label, amount: centsToInput(x.priceCents), variationId: x.id }] });
                  }}>
                    <Plus /> Add to Invoice
                  </Button>
                </li>
              ))}
            </ul>
          </div>
        )}

        <dl className="ml-auto mt-6 max-w-sm space-y-1 text-base">
          <div className="flex justify-between"><dt>Subtotal (ex GST)</dt><dd className="tabular-nums">{formatMoney(totals.subtotalCents)}</dd></div>
          <div className="flex justify-between text-muted"><dt>GST</dt><dd className="tabular-nums">{formatMoney(totals.gstCents)}</dd></div>
          <div className="flex justify-between border-t-2 border-line pt-2 text-xl font-extrabold"><dt>Total (inc GST)</dt><dd className="tabular-nums" aria-live="polite">{formatMoney(totals.totalCents)}</dd></div>
        </dl>
      </div>

      <MoreDetails open={!!initial.notes}>
        <Field label="Note on the invoice" htmlFor="invNotes" optional>
          <Textarea id="invNotes" value={v.notes} onChange={(e) => setV({ ...v, notes: e.target.value })} placeholder="e.g. Thank you for your business. Please use the invoice number as the payment reference." />
        </Field>
      </MoreDetails>

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Button type="button" variant="secondary" size="lg" onClick={() => router.back()} disabled={saving}>Cancel</Button>
        {(!editingStatus || editingStatus === "DRAFT") && (
          <Button type="button" variant="secondary" size="lg" onClick={() => save(false)} disabled={saving}><Check /> Save as Draft</Button>
        )}
        <Button type="button" size="lg" onClick={() => save(true)} disabled={saving}>
          {editingStatus === "SENT" ? <><Check /> Save Changes</> : <><Send /> Save &amp; Mark as Sent</>}
        </Button>
      </div>
    </div>
  );
}
