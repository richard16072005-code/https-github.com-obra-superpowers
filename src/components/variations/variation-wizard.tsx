"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Camera, ImagePlus, Minus, Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { NativeSelect } from "@/components/ui/native-select";
import { Field } from "@/components/forms/field";
import { MoneyInput, PercentInput } from "@/components/forms/money-input";
import { ChoiceCards, Wizard, type WizardStep } from "@/components/forms/wizard";
import { TRADE_TYPES, VARIATION_REASONS, WHO_PAYS } from "@/lib/constants";
import { addGst, applyMarkup, formatMoney, gstOn, markupAmount, parseMoney, parsePercent } from "@/lib/money";
import { addVariationPhotos, saveVariation, type VariationInput } from "@/lib/actions/variations";

export type WizardProject = {
  id: string;
  name: string;
  contingencyLeftCents: number;
  stages: { id: string; name: string; when: string }[];
};

export function VariationWizard({
  projects,
  trades,
  initial,
  gstBps,
  editing,
}: {
  projects: WizardProject[];
  trades: { id: string; name: string; type: string }[];
  initial: VariationInput;
  gstBps: number;
  editing?: boolean;
}) {
  const router = useRouter();
  const [v, setV] = useState<VariationInput>(initial);
  const [photos, setPhotos] = useState<File[]>([]);
  const [saving, setSaving] = useState(false);
  const camera = useRef<HTMLInputElement>(null);
  const library = useRef<HTMLInputElement>(null);
  const previews = useMemo(() => photos.map((f) => URL.createObjectURL(f)), [photos]);
  useEffect(() => () => previews.forEach((u) => URL.revokeObjectURL(u)), [previews]);

  const project = projects.find((p) => p.id === v.projectId);
  const cost = parseMoney(v.cost);
  const markup = parsePercent(v.markup);
  const price = cost !== null && markup !== null ? applyMarkup(cost, markup) : null;
  const set = (k: keyof VariationInput) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setV({ ...v, [k]: e.target.value });
  const days = Number(v.extraDays || "0");

  async function finish() {
    setSaving(true);
    const res = await saveVariation(v);
    if (!res.ok) {
      setSaving(false);
      toast.error(res.error);
      return;
    }
    if (photos.length) {
      const fd = new FormData();
      photos.forEach((p) => fd.append("photos", p));
      const up = await addVariationPhotos(res.data.id, fd);
      if (!up.ok) toast.error(`Saved, but the photos didn't upload: ${up.error}`);
    }
    setSaving(false);
    toast.success(editing ? "Extra cost saved ✓" : "Extra cost saved as a draft ✓");
    router.push(`/variations/${res.data.id}`);
    router.refresh();
  }

  const steps: WizardStep[] = [];

  if (!initial.projectId) {
    steps.push({
      title: "Which project?",
      validate: () => (!v.projectId ? "Please choose the project." : null),
      content: (
        <Field label="Project" htmlFor="projectId">
          <NativeSelect id="projectId" value={v.projectId} onChange={(e) => setV({ ...v, projectId: e.target.value, stageId: "" })}>
            <option value="">Choose a project…</option>
            {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </NativeSelect>
        </Field>
      ),
    });
  }

  steps.push(
    {
      title: "What happened?",
      intro: project ? `On ${project.name}.` : undefined,
      validate: () => (!v.title.trim() ? "Please give it a short name." : !v.description.trim() ? "Please describe what happened." : null),
      content: (
        <>
          <Field label="Short name" htmlFor="title" hint="A few words everyone will recognise.">
            <Input id="title" value={v.title} onChange={set("title")} placeholder="e.g. Rotten subfloor under kitchen" autoFocus />
          </Field>
          <Field label="What happened?" htmlFor="description" hint="This goes on the notice to the client, so keep it clear.">
            <Textarea id="description" rows={5} value={v.description} onChange={set("description")}
              placeholder="e.g. When the old kitchen floor was lifted, about 18 m² of joists were found rotten from a long-term leak. They need replacing before the new floor can go down." />
          </Field>
        </>
      ),
    },
    {
      title: "Which trade does it affect?",
      intro: "The extra cost goes onto this part of the budget.",
      validate: () => (!v.category ? "Please choose which trade it affects." : null),
      content: (
        <>
          <ChoiceCards
            name="category"
            columns={2}
            value={v.category}
            onChange={(category) => {
              const only = trades.filter((t) => t.type === category);
              setV({ ...v, category, tradeId: only.length === 1 ? only[0].id : "" });
            }}
            options={TRADE_TYPES.map((t) => ({ value: t.code, label: t.label }))}
          />
          {v.category && (
            <Field label="Which business is doing the work?" htmlFor="tradeId" optional>
              <NativeSelect id="tradeId" value={v.tradeId} onChange={set("tradeId")}>
                <option value="">Not sure yet</option>
                {trades.filter((t) => t.type === v.category).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                {trades.some((t) => t.type !== v.category) && (
                  <optgroup label="Other trades">
                    {trades.filter((t) => t.type !== v.category).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                  </optgroup>
                )}
              </NativeSelect>
            </Field>
          )}
        </>
      ),
    },
    {
      title: "Why did it happen?",
      validate: () => (!v.reason ? "Please choose a reason." : null),
      content: (
        <ChoiceCards name="reason" value={v.reason} onChange={(reason) => setV({ ...v, reason })}
          options={VARIATION_REASONS.map((r) => ({ value: r.code, label: r.label, hint: r.example }))} />
      ),
    },
    {
      title: "How much will it cost?",
      intro: "Our cost to do the work, not including GST or markup.",
      validate: () => (cost === null || cost <= 0 ? "Please enter the cost in dollars, like 1200." : null),
      content: (
        <>
          <Field label="Our cost (ex GST)" htmlFor="cost" help="What it will cost us: the trade's quote plus materials. Don't add GST or markup; that's done for you on the next step.">
            <MoneyInput id="cost" value={v.cost} onChange={(c) => setV({ ...v, cost: c })} placeholder="e.g. 6,850" autoFocus />
          </Field>
          <Field label="Extra days it adds to the job" htmlFor="extraDays">
            <div className="flex items-center gap-3">
              <Button type="button" variant="secondary" size="icon" aria-label="One less day" onClick={() => setV({ ...v, extraDays: String(Math.max(0, days - 1)) })}><Minus /></Button>
              <Input id="extraDays" inputMode="numeric" className="w-24 text-center text-lg font-bold" value={v.extraDays} onChange={set("extraDays")} />
              <Button type="button" variant="secondary" size="icon" aria-label="One more day" onClick={() => setV({ ...v, extraDays: String(days + 1) })}><Plus /></Button>
              <span className="text-base text-muted">{days === 1 ? "day" : "days"}</span>
            </div>
          </Field>
          {days > 0 && project && project.stages.length > 0 && (
            <Field label="Which stage gets pushed out?" htmlFor="stageId" optional hint="When the client approves, we'll offer to move this stage (and the ones after it) out by the extra days.">
              <NativeSelect id="stageId" value={v.stageId} onChange={set("stageId")}>
                <option value="">Don&apos;t change the schedule</option>
                {project.stages.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.when})</option>)}
              </NativeSelect>
            </Field>
          )}
        </>
      ),
    },
    {
      title: "Who pays?",
      validate: () => (!v.whoPays ? "Please choose who pays." : v.whoPays === "CLIENT" && (markup === null || markup < 0) ? "Please enter a markup percentage, like 15." : null),
      content: (
        <>
          <ChoiceCards name="whoPays" value={v.whoPays} onChange={(whoPays) => setV({ ...v, whoPays })}
            options={WHO_PAYS.map((w) => ({ value: w.code, label: w.label, hint: w.hint }))} />
          {v.whoPays === "CLIENT" && (
            <>
              <Field label="Markup" htmlFor="markup" help="Added on top of our cost. The default comes from Settings.">
                <PercentInput id="markup" value={v.markup} onChange={(m) => setV({ ...v, markup: m })} />
              </Field>
              {cost !== null && price !== null && markup !== null && (
                <dl className="grid gap-2 rounded-xl bg-surface p-4 text-base">
                  <div className="flex justify-between"><dt>Our cost</dt><dd className="tabular-nums">{formatMoney(cost)}</dd></div>
                  <div className="flex justify-between"><dt>Markup ({v.markup}%)</dt><dd className="tabular-nums">{formatMoney(markupAmount(cost, markup))}</dd></div>
                  <div className="flex justify-between font-bold"><dt>Price to client (ex GST)</dt><dd className="tabular-nums">{formatMoney(price)}</dd></div>
                  <div className="flex justify-between text-muted"><dt>GST</dt><dd className="tabular-nums">{formatMoney(gstOn(price, gstBps))}</dd></div>
                  <div className="flex justify-between border-t border-line pt-2 text-lg font-extrabold"><dt>Client pays (inc GST)</dt><dd className="tabular-nums">{formatMoney(addGst(price, gstBps))}</dd></div>
                </dl>
              )}
            </>
          )}
          {v.whoPays === "CONTINGENCY" && project && cost !== null && (
            <p className={project.contingencyLeftCents >= cost ? "rounded-xl bg-success-soft p-4 text-base text-green-800" : "rounded-xl bg-warning-soft p-4 text-base font-semibold text-warning-ink"}>
              {project.contingencyLeftCents >= cost
                ? `${project.name} has ${formatMoney(project.contingencyLeftCents)} of contingency left, so this is covered.`
                : `Heads up: ${project.name} only has ${formatMoney(project.contingencyLeftCents)} of contingency left. The rest will come out of profit.`}
            </p>
          )}
        </>
      ),
    },
    {
      title: "Add photos",
      intro: "Photos of the problem help the client understand. You can skip this and add them later.",
      content: (
        <>
          <input ref={camera} type="file" accept="image/*" capture="environment" className="sr-only"
            onChange={(e) => { setPhotos([...photos, ...Array.from(e.target.files ?? [])]); e.target.value = ""; }} />
          <input ref={library} type="file" accept="image/*" multiple className="sr-only"
            onChange={(e) => { setPhotos([...photos, ...Array.from(e.target.files ?? [])]); e.target.value = ""; }} />
          <div className="grid gap-3 sm:grid-cols-2">
            <Button type="button" size="lg" className="h-16 text-lg" onClick={() => camera.current?.click()}><Camera /> Take a Photo</Button>
            <Button type="button" variant="secondary" size="lg" className="h-16 text-lg" onClick={() => library.current?.click()}><ImagePlus /> Choose Photos</Button>
          </div>
          {photos.length > 0 && (
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {photos.map((p, i) => (
                <li key={i} className="relative overflow-hidden rounded-xl border border-line">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={previews[i]} alt={`Photo ${i + 1}`} className="aspect-square w-full object-cover" />
                  <button type="button" aria-label={`Remove photo ${i + 1}`} onClick={() => setPhotos(photos.filter((_, j) => j !== i))}
                    className="absolute right-2 top-2 grid h-11 w-11 cursor-pointer place-items-center rounded-full bg-ink/80 text-white">
                    <X className="size-5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
          {editing && <p className="text-base text-muted">Photos already saved stay as they are. Manage them on the extra cost&apos;s page.</p>}
        </>
      ),
    }
  );

  return <Wizard steps={steps} onFinish={finish} saving={saving} finishLabel={editing ? "Save Changes" : "Save Extra Cost"} onCancel={() => router.back()} />;
}
