"use client";

import { useState } from "react";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type WizardStep = {
  title: string;
  /** Short plain-English line under the title */
  intro?: string;
  content: React.ReactNode;
  /** Return an error message to stop the user moving on, or null if OK. */
  validate?: () => string | null;
};

/**
 * Step-by-step form. One step on screen at a time, a progress row at the top,
 * and big Back / Next buttons. The last step's button saves.
 */
export function Wizard({
  steps,
  onFinish,
  finishLabel = "Save",
  saving,
  onCancel,
}: {
  steps: WizardStep[];
  onFinish: () => void | Promise<void>;
  finishLabel?: string;
  saving?: boolean;
  onCancel?: () => void;
}) {
  const [index, setIndex] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const step = steps[index];
  const last = index === steps.length - 1;

  function next() {
    const problem = step.validate?.() ?? null;
    setError(problem);
    if (problem) return;
    if (last) void onFinish();
    else {
      setIndex(index + 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  function back() {
    setError(null);
    if (index === 0) onCancel?.();
    else setIndex(index - 1);
  }

  return (
    <div className="mx-auto max-w-2xl">
      {/* Progress */}
      <ol className="mb-6 flex items-center gap-2" aria-label="Progress">
        {steps.map((s, i) => (
          <li key={s.title} className="flex flex-1 items-center gap-2">
            <span
              className={cn(
                "grid h-9 w-9 shrink-0 place-items-center rounded-full text-sm font-bold transition-colors duration-200",
                i < index && "bg-success text-white",
                i === index && "bg-brand text-white",
                i > index && "bg-surface text-muted"
              )}
              aria-current={i === index ? "step" : undefined}
            >
              {i < index ? <Check className="size-5" aria-hidden /> : i + 1}
            </span>
            {i < steps.length - 1 && <span className={cn("h-1 flex-1 rounded-full", i < index ? "bg-success" : "bg-line")} />}
          </li>
        ))}
      </ol>
      <p className="mb-1 text-base font-semibold text-muted">
        Step {index + 1} of {steps.length}
      </p>
      <h2 className="text-2xl font-bold sm:text-3xl">{step.title}</h2>
      {step.intro && <p className="mt-2 text-lg text-muted">{step.intro}</p>}

      <div className="mt-6 space-y-6 rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-7">{step.content}</div>

      {error && (
        <p role="alert" className="mt-4 rounded-xl bg-danger-soft px-4 py-3 text-base font-semibold text-danger">
          {error}
        </p>
      )}

      <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
        <Button type="button" variant="secondary" size="lg" onClick={back} disabled={saving}>
          <ArrowLeft /> {index === 0 ? "Cancel" : "Back"}
        </Button>
        <Button type="button" size="lg" onClick={next} disabled={saving}>
          {last ? (
            <>
              <Check /> {saving ? "Saving…" : finishLabel}
            </>
          ) : (
            <>
              Next <ArrowRight />
            </>
          )}
        </Button>
      </div>
    </div>
  );
}

/** Big tappable choice cards (radio buttons that look like buttons). */
export function ChoiceCards<T extends string>({
  name,
  value,
  onChange,
  options,
  columns = 1,
}: {
  name: string;
  value: T | "";
  onChange: (v: T) => void;
  options: { value: T; label: string; hint?: string; icon?: React.ReactNode }[];
  columns?: 1 | 2;
}) {
  return (
    <div role="radiogroup" className={cn("grid gap-3", columns === 2 && "sm:grid-cols-2")}>
      {options.map((o) => {
        const selected = value === o.value;
        return (
          <label
            key={o.value}
            className={cn(
              "flex min-h-16 cursor-pointer items-start gap-4 rounded-xl border-2 p-4 transition-colors duration-200",
              selected ? "border-brand bg-brand-soft" : "border-line hover:border-muted/50 hover:bg-surface"
            )}
          >
            <input
              type="radio"
              name={name}
              value={o.value}
              checked={selected}
              onChange={() => onChange(o.value)}
              className="mt-1 size-5 shrink-0 accent-[var(--color-brand)]"
            />
            {o.icon}
            <span>
              <span className="block text-base font-semibold">{o.label}</span>
              {o.hint && <span className="mt-0.5 block text-base text-muted">{o.hint}</span>}
            </span>
          </label>
        );
      })}
    </div>
  );
}
