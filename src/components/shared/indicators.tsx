import { CheckCircle2, AlertTriangle, XCircle } from "lucide-react";
import { Badge, type Tone } from "@/components/ui/badge";
import { HelpTip } from "@/components/shared/help-tip";
import { cn } from "@/lib/utils";
import { formatMoney, formatPercent, type Bps, type Cents } from "@/lib/money";
import type { Health } from "@/lib/finance";
import { projectStatusLabel, variationStatusLabel } from "@/lib/constants";

// ---------------------------------------------------------------- health (green / amber / red)

export const HEALTH_TEXT: Record<Health, string> = {
  good: "On track",
  warning: "Watch this",
  over: "Over budget",
};

const healthColour: Record<Health, string> = {
  good: "bg-success",
  warning: "bg-warning",
  over: "bg-danger",
};

/** Coloured dot + words (colour is never the only signal). */
export function HealthLabel({ health, text }: { health: Health; text?: string }) {
  const Icon = health === "good" ? CheckCircle2 : health === "warning" ? AlertTriangle : XCircle;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap text-sm font-semibold",
        health === "good" && "text-green-700",
        health === "warning" && "text-warning-ink",
        health === "over" && "text-danger"
      )}
    >
      <Icon className="size-4" aria-hidden />
      {text ?? HEALTH_TEXT[health]}
    </span>
  );
}

/**
 * Budget bar: solid = spent, lighter = committed (not invoiced yet), against the budget.
 * Turns amber at 80%, red over 100%.
 */
export function BudgetBar({
  spentCents,
  committedCents,
  budgetCents,
  health,
  className,
}: {
  spentCents: Cents;
  committedCents: Cents;
  budgetCents: Cents;
  health: Health;
  className?: string;
}) {
  const total = Math.max(budgetCents, spentCents + committedCents, 1);
  const spentPct = (spentCents / total) * 100; // display only
  const committedPct = (committedCents / total) * 100;
  const budgetPct = (budgetCents / total) * 100;
  return (
    <div className={cn("relative h-3.5 w-full overflow-hidden rounded-full bg-surface", className)} aria-hidden>
      <div className={cn("absolute inset-y-0 left-0", healthColour[health])} style={{ width: `${spentPct}%` }} />
      <div
        className={cn("absolute inset-y-0 opacity-40", healthColour[health])}
        style={{ left: `${spentPct}%`, width: `${committedPct}%` }}
      />
      {budgetPct < 100 && <div className="absolute inset-y-0 w-0.5 bg-ink" style={{ left: `${budgetPct}%` }} />}
    </div>
  );
}

/** Simple % bar (e.g. % of budget used on a project card). */
export function PercentBar({ bps, health }: { bps: Bps | null; health: Health }) {
  const pct = Math.min(Math.max((bps ?? 0) / 100, 0), 100);
  return (
    <div className="flex items-center gap-3">
      <div className="h-3 flex-1 overflow-hidden rounded-full bg-surface" aria-hidden>
        <div className={cn("h-full rounded-full", healthColour[health])} style={{ width: `${pct}%` }} />
      </div>
      <span className="w-14 text-right text-sm font-semibold tabular-nums">{formatPercent(bps, 0)}</span>
    </div>
  );
}

// ---------------------------------------------------------------- status badges

const projectTone: Record<string, Tone> = {
  QUOTED: "neutral",
  WON: "info",
  IN_PROGRESS: "brand",
  ON_HOLD: "warning",
  COMPLETE: "good",
};

export function ProjectStatusBadge({ status }: { status: string }) {
  return <Badge tone={projectTone[status] ?? "neutral"}>{projectStatusLabel(status)}</Badge>;
}

const variationTone: Record<string, Tone> = {
  DRAFT: "neutral",
  SENT: "warning",
  APPROVED: "info",
  REJECTED: "danger",
  INVOICED: "brand",
  PAID: "good",
};

export function VariationStatusBadge({ status }: { status: string }) {
  return <Badge tone={variationTone[status] ?? "neutral"}>{variationStatusLabel(status)}</Badge>;
}

// ---------------------------------------------------------------- big numbers

export function StatCard({
  label,
  value,
  sub,
  help,
  tone,
  icon,
}: {
  label: string;
  value: React.ReactNode;
  sub?: React.ReactNode;
  help?: React.ReactNode;
  tone?: "good" | "warning" | "danger";
  icon?: React.ReactNode;
}) {
  return (
    <div className="min-w-0 rounded-2xl border border-line bg-white p-5 shadow-soft">
      <div className="flex items-center gap-2 text-base font-semibold text-muted">
        {icon}
        <span>{label}</span>
        {help && <HelpTip>{help}</HelpTip>}
      </div>
      <div
        className={cn(
          "mt-2 text-2xl font-extrabold tabular-nums sm:text-3xl",
          tone === "good" && "text-green-700",
          tone === "warning" && "text-warning-ink",
          tone === "danger" && "text-danger"
        )}
      >
        {value}
      </div>
      {sub && <div className="mt-1 text-base text-muted">{sub}</div>}
    </div>
  );
}

/** Money with a red colour for negatives. */
export function Money({ cents, className }: { cents: Cents; className?: string }) {
  return <span className={cn("tabular-nums", cents < 0 && "text-danger", className)}>{formatMoney(cents)}</span>;
}

/** Green / amber / red tone for a profit figure. */
export function profitTone(profitCents: Cents, marginBps: Bps | null): "good" | "warning" | "danger" {
  if (profitCents < 0) return "danger";
  if (marginBps !== null && marginBps < 500) return "warning";
  return "good";
}
