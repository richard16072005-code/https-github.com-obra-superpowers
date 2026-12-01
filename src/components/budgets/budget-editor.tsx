"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Check, Save, Wand2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { HelpTip } from "@/components/shared/help-tip";
import { MoneyInput } from "@/components/forms/money-input";
import { Field } from "@/components/forms/field";
import { BUDGET_CATEGORIES } from "@/lib/constants";
import { centsToInput, formatMoney, formatPercent, parseMoney, percentOf, shareBps, splitByBps } from "@/lib/money";
import { leftToAllocate } from "@/lib/budget-rules";
import { saveBudget, saveProjectAsTemplate, type BudgetLineInput } from "@/lib/actions/budgets";
import { cn } from "@/lib/utils";

type Template = { id: string; name: string; lines: { category: string; percentBps: number }[] };

const HELP: Record<string, string> = {
  CONTINGENCY: "Money set aside for surprises. Extra costs we absorb can come out of here without touching profit.",
  PROFIT_MARGIN: "What we plan to make on the job. Usually whatever is left after everything else.",
};

export function BudgetEditor({
  projectId,
  contractCents,
  initial,
  trades,
  templates,
  defaultContingencyBps,
  isNew,
}: {
  projectId: string;
  contractCents: number;
  initial: BudgetLineInput[];
  trades: { id: string; name: string; type: string }[];
  templates: Template[];
  defaultContingencyBps: number;
  isNew: boolean;
}) {
  const router = useRouter();
  const [lines, setLines] = useState<BudgetLineInput[]>(() => {
    if (!isNew) return initial;
    // New budget: start with the default contingency filled in
    return initial.map((l) => (l.category === "CONTINGENCY" ? { ...l, amount: centsToInput(percentOf(contractCents, defaultContingencyBps)) } : l));
  });
  const [saving, setSaving] = useState(false);
  const [templateId, setTemplateId] = useState("");
  const [saveAs, setSaveAs] = useState<string | null>(null);

  const cents = lines.map((l) => (l.amount.trim() === "" ? 0 : parseMoney(l.amount)));
  const invalid = cents.some((c) => c === null || c < 0);
  const left = invalid ? null : leftToAllocate(contractCents, cents as number[]);
  const marginIdx = lines.findIndex((l) => l.category === "PROFIT_MARGIN");

  const setLine = (i: number, patch: Partial<BudgetLineInput>) => setLines(lines.map((l, j) => (j === i ? { ...l, ...patch } : l)));

  function applyTemplate(id: string) {
    const t = templates.find((x) => x.id === id);
    if (!t) return;
    const shares = lines.map((l) => t.lines.find((tl) => tl.category === l.category)?.percentBps ?? 0);
    const split = splitByBps(contractCents, shares);
    setLines(lines.map((l, i) => ({ ...l, amount: split[i] ? centsToInput(split[i]) : "" })));
    toast.success(`Filled in from "${t.name}". Adjust any line you like.`);
  }

  function restToMargin() {
    if (left === null || marginIdx < 0) return;
    const current = (cents[marginIdx] as number) ?? 0;
    setLine(marginIdx, { amount: centsToInput(Math.max(current + left, 0)) });
  }

  async function save() {
    setSaving(true);
    const res = await saveBudget(projectId, lines);
    setSaving(false);
    if (!res.ok) return toast.error(res.error);
    toast.success("Budget saved ✓");
    router.push(`/projects/${projectId}/budget`);
    router.refresh();
  }

  const tradeOptions = (category: string) => {
    const matching = trades.filter((t) => t.type === category);
    const others = trades.filter((t) => t.type !== category);
    return { matching, others };
  };

  return (
    <div className="pb-28">
      <div className="mb-6 grid gap-4 rounded-2xl bg-surface p-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
        <Field label="Start from a template" htmlFor="tpl" optional hint="Splits the contract value using a saved set of percentages. You can change any line after.">
          <NativeSelect id="tpl" value={templateId} onChange={(e) => setTemplateId(e.target.value)}>
            <option value="">Choose a template…</option>
            {templates.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </NativeSelect>
        </Field>
        <Button variant="secondary" disabled={!templateId} onClick={() => applyTemplate(templateId)}>
          <Wand2 /> Fill In
        </Button>
      </div>

      <ul className="space-y-3">
        {lines.map((l, i) => {
          const cat = BUDGET_CATEGORIES.find((c) => c.code === l.category)!;
          const c = cents[i];
          const special = l.category === "CONTINGENCY" || l.category === "PROFIT_MARGIN";
          const { matching, others } = tradeOptions(l.category);
          return (
            <li key={l.category} className={cn("grid gap-3 rounded-2xl border border-line bg-white p-4 shadow-soft md:grid-cols-[12rem_minmax(0,1fr)_minmax(0,1fr)] md:items-center", special && "bg-surface")}>
              <label htmlFor={`amt-${l.category}`} className="flex items-center gap-2 text-lg font-bold">
                {cat.label}
                {HELP[l.category] && <HelpTip>{HELP[l.category]}</HelpTip>}
              </label>
              <div>
                <MoneyInput id={`amt-${l.category}`} value={l.amount} onChange={(amount) => setLine(i, { amount })} placeholder="0" />
                {c !== null && c > 0 && contractCents > 0 && (
                  <p className="mt-1 text-sm text-muted">{formatPercent(shareBps(c, contractCents))} of contract</p>
                )}
              </div>
              {special ? (
                <span className="hidden md:block" />
              ) : (
                <NativeSelect aria-label={`Trade for ${cat.label}`} value={l.tradeId} onChange={(e) => setLine(i, { tradeId: e.target.value })}>
                  <option value="">No trade picked yet</option>
                  {matching.length > 0 && (
                    <optgroup label={cat.label}>
                      {matching.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                    </optgroup>
                  )}
                  {others.length > 0 && (
                    <optgroup label="Other trades">
                      {others.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                    </optgroup>
                  )}
                </NativeSelect>
              )}
            </li>
          );
        })}
      </ul>

      {/* Live "left to allocate" bar, always visible */}
      <div className="fixed inset-x-0 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-20 border-t border-line bg-white/95 backdrop-blur lg:bottom-0 lg:left-72">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-3 px-4 py-3 sm:px-6 lg:px-10">
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-2 text-sm font-semibold text-muted">
              Left to allocate
              <HelpTip>The contract value ({formatMoney(contractCents)}) minus all the lines above. It needs to be $0.00 before you can save, so the budget always adds up.</HelpTip>
            </p>
            <p
              className={cn(
                "text-2xl font-extrabold tabular-nums",
                left === null ? "text-danger" : left === 0 ? "text-green-700" : left > 0 ? "text-warning-ink" : "text-danger"
              )}
              aria-live="polite"
            >
              {left === null ? "Check the amounts" : left === 0 ? "$0.00 ✓ All allocated" : left > 0 ? formatMoney(left) : `${formatMoney(-left)} too much`}
            </p>
          </div>
          {left !== null && left !== 0 && (
            <Button variant="secondary" onClick={restToMargin}>
              {left > 0 ? "Put the rest in Profit Margin" : "Take it off Profit Margin"}
            </Button>
          )}
          {!isNew && left === 0 && (
            <Button variant="ghost" onClick={() => setSaveAs("")}>
              <Save /> Save as Template
            </Button>
          )}
          <Button size="lg" onClick={save} disabled={saving || left !== 0}>
            <Check /> {saving ? "Saving…" : "Save Budget"}
          </Button>
        </div>
      </div>

      <Dialog open={saveAs !== null} onOpenChange={(o) => !o && setSaveAs(null)}>
        <DialogContent>
          <DialogTitle>Save as a template</DialogTitle>
          <DialogDescription>Saves this budget&apos;s split as percentages, so you can reuse it on similar jobs.</DialogDescription>
          <form
            className="mt-5 space-y-5"
            onSubmit={async (e) => {
              e.preventDefault();
              await saveBudget(projectId, lines);
              const res = await saveProjectAsTemplate(projectId, saveAs ?? "");
              if (!res.ok) return toast.error(res.error);
              toast.success("Template saved ✓");
              setSaveAs(null);
            }}
          >
            <Field label="Template name" htmlFor="tplName">
              <Input id="tplName" value={saveAs ?? ""} onChange={(e) => setSaveAs(e.target.value)} placeholder="e.g. Bathroom Reno" autoFocus />
            </Field>
            <div className="flex justify-end gap-3">
              <Button type="button" variant="secondary" onClick={() => setSaveAs(null)}>Cancel</Button>
              <Button type="submit"><Check /> Save Template</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
