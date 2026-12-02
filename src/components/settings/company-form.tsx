"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/forms/field";
import { PercentInput } from "@/components/forms/money-input";
import { saveCompany, type CompanyInput } from "@/lib/actions/settings";

export function CompanyForm({ initial }: { initial: CompanyInput }) {
  const router = useRouter();
  const [v, setV] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const set = (k: keyof CompanyInput) => (e: React.ChangeEvent<HTMLInputElement>) => setV({ ...v, [k]: e.target.value });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const res = await saveCompany(v);
    setSaving(false);
    if (!res.ok) {
      setErrors(res.fieldErrors ?? {});
      return toast.error(res.error);
    }
    setErrors({});
    toast.success("Settings saved ✓");
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="space-y-8" noValidate>
      <section className="space-y-5">
        <h3 className="text-lg font-bold">Company details</h3>
        <p className="-mt-3 text-base text-muted">Shown on extra-cost notices and reports.</p>
        <Field label="Company name" htmlFor="companyName" error={errors.companyName}>
          <Input id="companyName" value={v.companyName} onChange={set("companyName")} placeholder="e.g. Casava Construction Pty Ltd" />
        </Field>
        <Field label="ABN" htmlFor="abn" optional error={errors.abn}>
          <Input id="abn" inputMode="numeric" value={v.abn} onChange={set("abn")} placeholder="e.g. 51 824 753 556" />
        </Field>
        <Field label="Business address" htmlFor="address" optional>
          <Input id="address" value={v.address} onChange={set("address")} placeholder="e.g. Unit 3, 12 Industrial Rd, Kirrawee NSW 2232" />
        </Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Phone" htmlFor="phone" optional>
            <Input id="phone" type="tel" value={v.phone} onChange={set("phone")} placeholder="e.g. 02 9000 0000" />
          </Field>
          <Field label="Email" htmlFor="email" optional error={errors.email}>
            <Input id="email" type="email" value={v.email} onChange={set("email")} placeholder="e.g. office@casava.com.au" />
          </Field>
        </div>
      </section>

      <section className="space-y-5 border-t border-line pt-6">
        <h3 className="text-lg font-bold">Defaults</h3>
        <p className="-mt-3 text-base text-muted">Used as the starting point on new budgets and extra costs. You can still change them each time.</p>
        <Field label="GST rate" htmlFor="gst" error={errors.gst} help="Goods and Services Tax. In Australia it's 10%. All amounts are stored without GST and it's added where needed.">
          <PercentInput id="gst" value={v.gst} onChange={(gst) => setV({ ...v, gst })} placeholder="10" />
        </Field>
        <Field label="Markup on extra costs" htmlFor="markup" error={errors.markup} help="Added on top of our cost when the client pays for an extra cost. A $1,000 cost with 15% markup is charged at $1,150.">
          <PercentInput id="markup" value={v.markup} onChange={(markup) => setV({ ...v, markup })} placeholder="15" />
        </Field>
        <Field label="Contingency on new budgets" htmlFor="contingency" error={errors.contingency} help="Money set aside in each budget for surprises. Extra costs we absorb can come out of it without touching profit.">
          <PercentInput id="contingency" value={v.contingency} onChange={(contingency) => setV({ ...v, contingency })} placeholder="10" />
        </Field>
      </section>

      <section className="space-y-5 border-t border-line pt-6">
        <h3 className="text-lg font-bold">Invoices and bills</h3>
        <p className="-mt-3 text-base text-muted">Your bank details are printed on client invoices so they know where to pay.</p>
        <Field label="Account name" htmlFor="bankAccountName" optional>
          <Input id="bankAccountName" value={v.bankAccountName} onChange={set("bankAccountName")} placeholder="e.g. Casava Construction Pty Ltd" />
        </Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="BSB" htmlFor="bankBsb" optional error={errors.bankBsb}>
            <Input id="bankBsb" inputMode="numeric" value={v.bankBsb} onChange={set("bankBsb")} placeholder="e.g. 062-000" />
          </Field>
          <Field label="Account number" htmlFor="bankAccountNumber" optional>
            <Input id="bankAccountNumber" inputMode="numeric" value={v.bankAccountNumber} onChange={set("bankAccountNumber")} placeholder="e.g. 1234 5678" />
          </Field>
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Client invoices are due after" htmlFor="invoiceTermsDays" error={errors.invoiceTermsDays} help="The due date on new invoices is the invoice date plus this many days.">
            <div className="flex items-center gap-3">
              <Input id="invoiceTermsDays" inputMode="numeric" className="w-24" value={v.invoiceTermsDays} onChange={set("invoiceTermsDays")} />
              <span className="text-base text-muted">days</span>
            </div>
          </Field>
          <Field label="We usually pay bills within" htmlFor="billTermsDays" error={errors.billTermsDays} help="The due date on new bills from trades and suppliers, unless you set one.">
            <div className="flex items-center gap-3">
              <Input id="billTermsDays" inputMode="numeric" className="w-24" value={v.billTermsDays} onChange={set("billTermsDays")} />
              <span className="text-base text-muted">days</span>
            </div>
          </Field>
        </div>
      </section>

      <Button type="submit" size="lg" disabled={saving}>
        <Check /> {saving ? "Saving…" : "Save Settings"}
      </Button>
    </form>
  );
}
