"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { NativeSelect } from "@/components/ui/native-select";
import { Field, MoreDetails } from "@/components/forms/field";
import { TRADE_TYPES } from "@/lib/constants";
import { saveTrade, type TradeInput } from "@/lib/actions/trades";

export function TradeForm({ initial }: { initial?: TradeInput }) {
  const router = useRouter();
  const [v, setV] = useState<TradeInput>(
    initial ?? { businessName: "", tradeType: "", contactName: "", phone: "", email: "", abn: "", insuranceExpiry: "", notes: "", bankAccountName: "", bankBsb: "", bankAccountNumber: "" }
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const set = (k: keyof TradeInput) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setV({ ...v, [k]: e.target.value });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const res = await saveTrade(v);
    setSaving(false);
    if (!res.ok) {
      setErrors(res.fieldErrors ?? {});
      toast.error(res.error);
      return;
    }
    toast.success(`${v.businessName} saved ✓`);
    router.push(`/trades/${res.data.id}`);
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="mx-auto max-w-2xl space-y-6 rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-7" noValidate>
      <Field label="Business name" htmlFor="businessName" error={errors.businessName}>
        <Input id="businessName" value={v.businessName} onChange={set("businessName")} placeholder="e.g. ABC Plumbing" aria-invalid={!!errors.businessName} autoFocus />
      </Field>
      <Field label="What kind of trade?" htmlFor="tradeType" error={errors.tradeType}>
        <NativeSelect id="tradeType" value={v.tradeType} onChange={set("tradeType")} aria-invalid={!!errors.tradeType}>
          <option value="">Choose one…</option>
          {TRADE_TYPES.map((t) => (
            <option key={t.code} value={t.code}>
              {t.label}
            </option>
          ))}
        </NativeSelect>
      </Field>
      <Field label="Contact person" htmlFor="contactName" optional>
        <Input id="contactName" value={v.contactName} onChange={set("contactName")} placeholder="e.g. Tony Russo" />
      </Field>
      <Field label="Phone" htmlFor="phone" optional>
        <Input id="phone" type="tel" inputMode="tel" value={v.phone} onChange={set("phone")} placeholder="e.g. 0412 345 678" />
      </Field>
      <Field label="Insurance expiry date" htmlFor="insuranceExpiry" optional error={errors.insuranceExpiry}
        help="The date their public liability insurance runs out. We'll warn you 30 days before.">
        <Input id="insuranceExpiry" type="date" value={v.insuranceExpiry} onChange={set("insuranceExpiry")} className="max-w-xs" />
      </Field>
      <MoreDetails open={!!(initial?.email || initial?.abn || initial?.notes || initial?.bankBsb || errors.email || errors.abn || errors.bankBsb || errors.bankAccountNumber)}>
        <Field label="Email" htmlFor="email" optional error={errors.email}>
          <Input id="email" type="email" inputMode="email" value={v.email} onChange={set("email")} placeholder="e.g. office@abcplumbing.com.au" aria-invalid={!!errors.email} />
        </Field>
        <Field label="ABN" htmlFor="abn" optional error={errors.abn} help="Their 11-digit Australian Business Number, from their quote or invoice.">
          <Input id="abn" inputMode="numeric" value={v.abn} onChange={set("abn")} placeholder="e.g. 51 824 753 556" aria-invalid={!!errors.abn} />
        </Field>
        <div className="rounded-xl bg-surface p-4">
          <p className="mb-3 text-base font-bold">Bank details (to pay their bills)</p>
          <div className="space-y-4">
            <Field label="Account name" htmlFor="bankAccountName" optional>
              <Input id="bankAccountName" value={v.bankAccountName} onChange={set("bankAccountName")} placeholder="e.g. ABC Plumbing Pty Ltd" />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="BSB" htmlFor="bankBsb" optional error={errors.bankBsb}>
                <Input id="bankBsb" inputMode="numeric" value={v.bankBsb} onChange={set("bankBsb")} placeholder="e.g. 062-000" aria-invalid={!!errors.bankBsb} />
              </Field>
              <Field label="Account number" htmlFor="bankAccountNumber" optional error={errors.bankAccountNumber}>
                <Input id="bankAccountNumber" inputMode="numeric" value={v.bankAccountNumber} onChange={set("bankAccountNumber")} placeholder="e.g. 1234 5678" aria-invalid={!!errors.bankAccountNumber} />
              </Field>
            </div>
          </div>
        </div>
        <Field label="Notes" htmlFor="notes" optional>
          <Textarea id="notes" value={v.notes} onChange={set("notes")} placeholder="e.g. Prefers texts. Licence no. 123456C." />
        </Field>
      </MoreDetails>
      <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
        <Button type="button" variant="secondary" size="lg" onClick={() => router.back()}>
          Cancel
        </Button>
        <Button type="submit" size="lg" disabled={saving}>
          <Check /> {saving ? "Saving…" : "Save Trade"}
        </Button>
      </div>
    </form>
  );
}
