"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { CalendarPlus, Check, Pencil, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { NativeSelect } from "@/components/ui/native-select";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Field } from "@/components/forms/field";
import { DeleteButton } from "@/components/shared/delete-button";
import { EmptyState } from "@/components/shared/empty-state";
import { saveStage, setStageDone, type StageInput } from "@/lib/actions/projects";
import { cn } from "@/lib/utils";

export type StageRow = {
  id: string;
  name: string;
  startDate: string; // yyyy-mm-dd
  endDate: string;
  startText: string;
  endText: string;
  tradeId: string;
  tradeName: string | null;
  done: boolean;
  overdueText: string | null;
  onNow: boolean;
};

const COMMON_STAGES = [
  "Demolition", "Framing", "Electrical rough-in", "Plumbing rough-in", "Waterproofing", "Plastering",
  "Joinery install", "Tiling", "Painting", "Flooring", "Electrical fit-off", "Plumbing fit-off", "Final clean", "Handover",
];

export function StageList({
  projectId,
  stages,
  trades,
  defaultDate,
}: {
  projectId: string;
  stages: StageRow[];
  trades: { id: string; name: string }[];
  defaultDate: string;
}) {
  const router = useRouter();
  const [editing, setEditing] = useState<StageInput | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const blank = (): StageInput => ({ projectId, name: "", startDate: defaultDate, endDate: defaultDate, tradeId: "" });

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    const res = await saveStage(editing);
    setSaving(false);
    if (!res.ok) {
      setErrors(res.fieldErrors ?? {});
      toast.error(res.error);
      return;
    }
    toast.success(`${editing.name} saved ✓`);
    setEditing(null);
    router.refresh();
  }

  async function toggle(s: StageRow) {
    const res = await setStageDone(s.id, !s.done);
    if (res.ok) {
      toast.success(s.done ? `${s.name} marked as not done` : `${s.name} marked as done ✓`);
      router.refresh();
    }
  }

  const addButton = (
    <Button size="lg" onClick={() => { setErrors({}); setEditing(blank()); }}>
      <CalendarPlus /> Add Stage
    </Button>
  );

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <p className="text-lg text-muted">The stages of this job, in order. Tick them off as they finish.</p>
        {addButton}
      </div>

      {stages.length === 0 ? (
        <EmptyState icon={CalendarPlus} title="No stages yet" action={addButton}>
          Add the stages of this job (demolition, framing, plaster, handover…) with dates and who&apos;s doing them. They&apos;ll show on the Calendar.
        </EmptyState>
      ) : (
        <ol className="space-y-3">
          {stages.map((s) => (
            <li
              key={s.id}
              className={cn(
                "flex flex-col gap-3 rounded-2xl border bg-white p-4 shadow-soft sm:flex-row sm:items-center",
                s.overdueText ? "border-danger/40 bg-danger-soft/30" : "border-line",
                s.done && "opacity-75"
              )}
            >
              <button
                type="button"
                onClick={() => toggle(s)}
                aria-label={s.done ? `Mark ${s.name} as not done` : `Mark ${s.name} as done`}
                className={cn(
                  "grid h-12 w-12 shrink-0 cursor-pointer place-items-center rounded-full border-2 transition-colors duration-200",
                  s.done ? "border-success bg-success text-white" : "border-line hover:border-success"
                )}
              >
                {s.done && <Check className="size-6" />}
              </button>
              <div className="min-w-0 flex-1">
                <p className={cn("text-lg font-bold", s.done && "line-through decoration-2")}>{s.name}</p>
                <p className="text-base text-muted">
                  {s.startText === s.endText ? s.startText : `${s.startText} – ${s.endText}`}
                  {s.tradeName ? ` · ${s.tradeName}` : " · No trade assigned"}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {s.done ? <Badge tone="good">Done</Badge> : s.overdueText ? <Badge tone="danger">{s.overdueText}</Badge> : s.onNow ? <Badge tone="brand">On now</Badge> : null}
                {s.done && (
                  <Button variant="ghost" size="icon" aria-label={`Undo done for ${s.name}`} onClick={() => toggle(s)}>
                    <RotateCcw className="text-muted" />
                  </Button>
                )}
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Edit ${s.name}`}
                  onClick={() => {
                    setErrors({});
                    setEditing({ id: s.id, projectId, name: s.name, startDate: s.startDate, endDate: s.endDate, tradeId: s.tradeId });
                  }}
                >
                  <Pencil className="text-muted" />
                </Button>
                <DeleteButton kind="stage" id={s.id} thing={s.name} iconOnly />
              </div>
            </li>
          ))}
        </ol>
      )}

      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent>
          <DialogTitle>{editing?.id ? "Edit stage" : "Add a stage"}</DialogTitle>
          <DialogDescription>Pick a name, the dates and who&apos;s doing it.</DialogDescription>
          {editing && (
            <form onSubmit={save} className="mt-5 space-y-5" noValidate>
              <Field label="Stage name" htmlFor="stageName" error={errors.name}>
                <Input id="stageName" list="common-stages" value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} placeholder="e.g. Plastering" autoFocus />
                <datalist id="common-stages">
                  {COMMON_STAGES.map((n) => <option key={n} value={n} />)}
                </datalist>
              </Field>
              <div className="grid gap-5 sm:grid-cols-2">
                <Field label="Starts" htmlFor="stageStart" error={errors.startDate}>
                  <Input id="stageStart" type="date" value={editing.startDate}
                    onChange={(e) => setEditing({ ...editing, startDate: e.target.value, endDate: editing.endDate < e.target.value ? e.target.value : editing.endDate })} />
                </Field>
                <Field label="Finishes" htmlFor="stageEnd" error={errors.endDate}>
                  <Input id="stageEnd" type="date" value={editing.endDate} min={editing.startDate} onChange={(e) => setEditing({ ...editing, endDate: e.target.value })} />
                </Field>
              </div>
              <Field label="Trade doing the work" htmlFor="stageTrade" optional>
                <NativeSelect id="stageTrade" value={editing.tradeId} onChange={(e) => setEditing({ ...editing, tradeId: e.target.value })}>
                  <option value="">None / our own team</option>
                  {trades.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                </NativeSelect>
              </Field>
              <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
                <Button type="button" variant="secondary" onClick={() => setEditing(null)}>Cancel</Button>
                <Button type="submit" disabled={saving}><Check /> {saving ? "Saving…" : "Save Stage"}</Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
