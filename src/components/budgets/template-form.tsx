"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/forms/field";
import { PercentInput } from "@/components/forms/money-input";
import { BUDGET_CATEGORIES } from "@/lib/constants";
import { parsePercent } from "@/lib/money";
import { saveTemplate, type TemplateInput } from "@/lib/actions/budgets";
import { cn } from "@/lib/utils";

export function TemplateForm({ initial }: { initial: TemplateInput }) {
  const router = useRouter();
  const [v, setV] = useState(initial);
  const [saving, setSaving] = useState(false);
  const values = v.lines.map((l) => (l.percent.trim() === "" ? 0 : parsePercent(l.percent)));
  const total = values.some((x) => x === null) ? null : (values as number[]).reduce((a, b) => a + b, 0);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const res = await saveTemplate(v);
    setSaving(false);
    if (!res.ok) return toast.error(res.error);
    toast.success(`Template "${v.name}" saved ✓`);
    router.push("/budgets");
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="mx-auto max-w-2xl space-y-6" noValidate>
      <div className="space-y-5 rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-7">
        <Field label="Template name" htmlFor="tName">
          <Input id="tName" value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} placeholder="e.g. Bathroom Reno" autoFocus />
        </Field>
        <Field label="What's it for?" htmlFor="tDesc" optional>
          <Input id="tDesc" value={v.description} onChange={(e) => setV({ ...v, description: e.target.value })} placeholder="e.g. Single bathroom, mid-range finishes" />
        </Field>
      </div>
      <div className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-7">
        <h2 className="text-lg font-bold">Split (% of contract value)</h2>
        <p className="mb-4 text-base text-muted">These need to add up to 100%.</p>
        <ul className="divide-y divide-line">
          {v.lines.map((l, i) => (
            <li key={l.category} className="flex items-center justify-between gap-4 py-2">
              <label htmlFor={`p-${l.category}`} className="text-base font-semibold">{BUDGET_CATEGORIES.find((c) => c.code === l.category)?.label}</label>
              <PercentInput id={`p-${l.category}`} value={l.percent} placeholder="0"
                onChange={(percent) => setV({ ...v, lines: v.lines.map((x, j) => (j === i ? { ...x, percent } : x)) })} />
            </li>
          ))}
        </ul>
        <p className={cn("mt-4 text-xl font-extrabold", total === 10000 ? "text-green-700" : "text-warning-ink")} aria-live="polite">
          Total: {total === null ? "check the numbers" : `${total / 100}%`} {total === 10000 && "✓"}
        </p>
      </div>
      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Button type="button" variant="secondary" size="lg" onClick={() => router.back()}>Cancel</Button>
        <Button type="submit" size="lg" disabled={saving || total !== 10000}><Check /> {saving ? "Saving…" : "Save Template"}</Button>
      </div>
    </form>
  );
}
