"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Camera, Check, Paperclip, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Field, MoreDetails } from "@/components/forms/field";
import { MoneyInput } from "@/components/forms/money-input";
import { ChoiceCards } from "@/components/forms/wizard";
import { BUDGET_CATEGORIES, COST_TYPES, INCOME_TYPES } from "@/lib/constants";
import { attachBillFile, removeBillFile, saveCost, saveIncome, type CostInput, type IncomeInput } from "@/lib/actions/money";

function GstToggle({ value, onChange }: { value: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="mt-2 flex flex-wrap gap-2" role="radiogroup" aria-label="Does this amount include GST?">
      {[
        { v: false, label: "Amount is ex GST" },
        { v: true, label: "Amount includes GST" },
      ].map((o) => (
        <label key={String(o.v)} className={`flex h-11 cursor-pointer items-center gap-2 rounded-full border-2 px-4 text-sm font-semibold transition-colors duration-200 ${value === o.v ? "border-brand bg-brand-soft text-brand-dark" : "border-line"}`}>
          <input type="radio" className="sr-only" checked={value === o.v} onChange={() => onChange(o.v)} />
          {o.label}
        </label>
      ))}
    </div>
  );
}

const typeForCategory = (cat: string) => (cat === "MATERIALS" ? "MATERIALS" : cat === "EQUIPMENT_HIRE" ? "HIRE" : "TRADE_INVOICE");

/** Give each opening a new `key` so the form starts fresh with `value`. */
export function CostDialog({
  value,
  onClose,
  trades,
  projects,
  existingFile,
  billTermsDays = 14,
}: {
  value: CostInput | null;
  onClose: () => void;
  trades: { id: string; name: string; type: string }[];
  /** Shown as a "Project" picker when the dialog is opened from the Bills page */
  projects?: { id: string; name: string }[];
  existingFile?: { name: string; url: string } | null;
  billTermsDays?: number;
}) {
  const router = useRouter();
  const [v, setV] = useState<CostInput | null>(value);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [keepFile, setKeepFile] = useState(!!existingFile);
  const camera = useRef<HTMLInputElement>(null);
  const picker = useRef<HTMLInputElement>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!v) return;
    if (projects && !v.projectId) {
      setErrors({ projectId: "Please choose the project." });
      return toast.error("Please choose the project.");
    }
    setSaving(true);
    const res = await saveCost(v);
    if (!res.ok) {
      setSaving(false);
      setErrors(res.fieldErrors ?? {});
      return toast.error(res.error);
    }
    if (file) {
      const fd = new FormData();
      fd.append("file", file);
      const up = await attachBillFile(res.data.id, fd);
      if (!up.ok) toast.error(`Saved, but the attachment didn't upload: ${up.error}`);
    } else if (existingFile && !keepFile) {
      await removeBillFile(res.data.id);
    }
    setSaving(false);
    toast.success(v.status === "SPENT" ? "Bill saved ✓" : "Money Out saved ✓");
    setErrors({});
    onClose();
    router.refresh();
  }

  return (
    <Dialog open={!!value} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogTitle>{v?.id ? "Edit Money Out" : "Add Money Out"}</DialogTitle>
        <DialogDescription>A trade invoice, materials, hire, or a quote you&apos;ve accepted.</DialogDescription>
        {v && (
          <form onSubmit={submit} className="mt-5 space-y-5" noValidate>
            {projects && (
              <Field label="Project" htmlFor="cProject" error={errors.projectId}>
                <NativeSelect id="cProject" value={v.projectId} onChange={(e) => setV({ ...v, projectId: e.target.value })}>
                  <option value="">Choose a project…</option>
                  {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </NativeSelect>
              </Field>
            )}
            <Field label="What was it for?" htmlFor="cDesc" error={errors.description}>
              <Input id="cDesc" value={v.description} onChange={(e) => setV({ ...v, description: e.target.value })} placeholder="e.g. Plastering: 50% progress" autoFocus />
            </Field>
            <Field label="Amount" htmlFor="cAmt" error={errors.amount}>
              <MoneyInput id="cAmt" value={v.amount} onChange={(amount) => setV({ ...v, amount })} placeholder="e.g. 8,250" />
              <GstToggle value={v.includesGst} onChange={(includesGst) => setV({ ...v, includesGst })} />
            </Field>
            <Field label="Has the invoice come in?" error={errors.status}
              help="Committed = you've accepted a quote or placed an order, but there's no invoice yet. Spent = the invoice has arrived.">
              <ChoiceCards name="cStatus" columns={2} value={v.status as "SPENT" | "COMMITTED"} onChange={(status) => setV({ ...v, status })}
                options={[{ value: "SPENT", label: "Yes: Spent" }, { value: "COMMITTED", label: "Not yet: Committed" }]} />
            </Field>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Budget line" htmlFor="cCat">
                <NativeSelect id="cCat" value={v.category} onChange={(e) => setV({ ...v, category: e.target.value, type: typeForCategory(e.target.value) })}>
                  <option value="">Not on the budget</option>
                  {BUDGET_CATEGORIES.filter((c) => c.code !== "PROFIT_MARGIN").map((c) => <option key={c.code} value={c.code}>{c.label}</option>)}
                </NativeSelect>
              </Field>
              <Field label="Date" htmlFor="cDate" error={errors.date}>
                <Input id="cDate" type="date" value={v.date} onChange={(e) => setV({ ...v, date: e.target.value })} />
              </Field>
            </div>
            <Field label="Who's it from?" htmlFor="cTrade" optional>
              <NativeSelect id="cTrade" value={v.tradeId} onChange={(e) => setV({ ...v, tradeId: e.target.value })}>
                <option value="">Someone not in Trades</option>
                {trades.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </NativeSelect>
            </Field>
            {v.status === "SPENT" && (
              <div className="space-y-5 rounded-xl bg-surface p-4">
                <p className="text-base font-bold">Paying the bill</p>
                <Field label="Due date" htmlFor="cDue" error={errors.dueDate} hint={v.dueDate ? undefined : `Leave empty for ${billTermsDays} days after the invoice date.`}>
                  <Input id="cDue" type="date" value={v.dueDate} onChange={(e) => setV({ ...v, dueDate: e.target.value })} className="max-w-xs" />
                </Field>
                <label className="flex min-h-12 cursor-pointer items-center gap-3 text-base font-semibold">
                  <input type="checkbox" className="size-6 accent-[var(--color-brand)]" checked={v.paid}
                    onChange={(e) => setV({ ...v, paid: e.target.checked, paidDate: v.paidDate || new Date().toISOString().slice(0, 10) })} />
                  We&apos;ve paid this
                </label>
                {v.paid && (
                  <Field label="Date paid" htmlFor="cPaid">
                    <Input id="cPaid" type="date" value={v.paidDate} onChange={(e) => setV({ ...v, paidDate: e.target.value })} className="max-w-xs" />
                  </Field>
                )}
                <div>
                  <p className="mb-2 text-base font-semibold">Their invoice <span className="font-normal text-muted">(optional)</span></p>
                  <input ref={camera} type="file" accept="image/*" capture="environment" className="sr-only" onChange={(e) => { setFile(e.target.files?.[0] ?? null); e.target.value = ""; }} />
                  <input ref={picker} type="file" accept="image/*,application/pdf" className="sr-only" onChange={(e) => { setFile(e.target.files?.[0] ?? null); e.target.value = ""; }} />
                  {file || (existingFile && keepFile) ? (
                    <div className="flex items-center gap-3 rounded-xl border-2 border-line bg-white px-4 py-2">
                      <Paperclip className="size-5 shrink-0 text-brand" aria-hidden />
                      <span className="min-w-0 flex-1 truncate text-base font-semibold">{file ? file.name : existingFile!.name}</span>
                      <Button type="button" variant="ghost" size="icon" aria-label="Remove attachment" onClick={() => { setFile(null); setKeepFile(false); }}>
                        <X className="text-muted" />
                      </Button>
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      <Button type="button" variant="secondary" onClick={() => camera.current?.click()}><Camera /> Take a Photo</Button>
                      <Button type="button" variant="ghost" onClick={() => picker.current?.click()}><Paperclip /> Attach PDF or Photo</Button>
                    </div>
                  )}
                </div>
              </div>
            )}
            <MoreDetails open={!!(value?.invoiceNumber || value?.supplierName)}>
              <Field label="Type" htmlFor="cType">
                <NativeSelect id="cType" value={v.type} onChange={(e) => setV({ ...v, type: e.target.value })}>
                  {COST_TYPES.map((t) => <option key={t.code} value={t.code}>{t.label}</option>)}
                </NativeSelect>
              </Field>
              <Field label="Supplier name" htmlFor="cSup" optional hint="If they're not in your Trades list.">
                <Input id="cSup" value={v.supplierName} onChange={(e) => setV({ ...v, supplierName: e.target.value })} placeholder="e.g. Bunnings" />
              </Field>
              <Field label="Invoice number" htmlFor="cInv" optional>
                <Input id="cInv" value={v.invoiceNumber} onChange={(e) => setV({ ...v, invoiceNumber: e.target.value })} placeholder="e.g. INV-1042" />
              </Field>
            </MoreDetails>
            <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
              <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
              <Button type="submit" disabled={saving}><Check /> {saving ? "Saving…" : "Save"}</Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

export function IncomeDialog({ value, onClose }: { value: IncomeInput | null; onClose: () => void }) {
  const router = useRouter();
  const [v, setV] = useState<IncomeInput | null>(value);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!v) return;
    setSaving(true);
    const res = await saveIncome(v);
    setSaving(false);
    if (!res.ok) {
      setErrors(res.fieldErrors ?? {});
      return toast.error(res.error);
    }
    toast.success("Money In saved ✓");
    setErrors({});
    onClose();
    router.refresh();
  }

  return (
    <Dialog open={!!value} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogTitle>{v?.id ? "Edit Money In" : "Add Money In"}</DialogTitle>
        <DialogDescription>A progress claim or invoice to the client, and whether it&apos;s been paid.</DialogDescription>
        {v && (
          <form onSubmit={submit} className="mt-5 space-y-5" noValidate>
            <Field label="What's the invoice for?" htmlFor="iDesc" error={errors.description}>
              <Input id="iDesc" value={v.description} onChange={(e) => setV({ ...v, description: e.target.value })} placeholder="e.g. Lock-up stage (20%)" autoFocus />
            </Field>
            <Field label="Amount" htmlFor="iAmt" error={errors.amount}>
              <MoneyInput id="iAmt" value={v.amount} onChange={(amount) => setV({ ...v, amount })} placeholder="e.g. 49,600" />
              <GstToggle value={v.includesGst} onChange={(includesGst) => setV({ ...v, includesGst })} />
            </Field>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Claim / invoice no." htmlFor="iRef" optional>
                <Input id="iRef" value={v.reference} onChange={(e) => setV({ ...v, reference: e.target.value })} placeholder="e.g. Claim 4" />
              </Field>
              <Field label="Invoice date" htmlFor="iRaised" error={errors.dateRaised}>
                <Input id="iRaised" type="date" value={v.dateRaised} onChange={(e) => setV({ ...v, dateRaised: e.target.value })} />
              </Field>
            </div>
            <label className="flex min-h-12 cursor-pointer items-center gap-3 text-base font-semibold">
              <input type="checkbox" className="size-6 accent-[var(--color-brand)]" checked={v.paid}
                onChange={(e) => setV({ ...v, paid: e.target.checked, datePaid: v.datePaid || v.dateRaised })} />
              The client has paid this
            </label>
            {v.paid && (
              <Field label="Date paid" htmlFor="iPaid" error={errors.datePaid}>
                <Input id="iPaid" type="date" value={v.datePaid} onChange={(e) => setV({ ...v, datePaid: e.target.value })} className="max-w-xs" />
              </Field>
            )}
            <MoreDetails>
              <Field label="Type" htmlFor="iType">
                <NativeSelect id="iType" value={v.type} onChange={(e) => setV({ ...v, type: e.target.value })}>
                  {INCOME_TYPES.map((t) => <option key={t.code} value={t.code}>{t.label}</option>)}
                </NativeSelect>
              </Field>
            </MoreDetails>
            <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
              <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
              <Button type="submit" disabled={saving}><Check /> {saving ? "Saving…" : "Save"}</Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
