import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { addDays, addMonths, dateToInput, type Period, type PeriodKind } from "@/lib/dates";
import { cn } from "@/lib/utils";

const KINDS: { key: PeriodKind; label: string }[] = [
  { key: "month", label: "Month" },
  { key: "quarter", label: "Quarter" },
  { key: "fy", label: "Financial year" },
];

export function PeriodPicker({ kind, period }: { kind: PeriodKind; period: Period }) {
  const step = kind === "month" ? 1 : kind === "quarter" ? 3 : 12;
  const prev = dateToInput(addMonths(period.start, -step));
  const next = dateToInput(addMonths(period.start, step));
  const mid = dateToInput(addDays(period.start, 1));
  const link = (k: PeriodKind, at: string) => `/profit-loss?period=${k}&at=${at}`;
  return (
    <div className="mb-6 flex flex-col gap-3 rounded-2xl bg-surface p-3 md:flex-row md:items-center md:justify-between">
      <div className="flex rounded-xl bg-white p-1 shadow-soft" role="tablist" aria-label="Period">
        {KINDS.map((k) => (
          <Link key={k.key} href={link(k.key, mid)} role="tab" aria-selected={kind === k.key}
            className={cn("flex h-11 flex-1 items-center justify-center whitespace-nowrap rounded-lg px-4 text-base font-semibold transition-colors duration-200", kind === k.key ? "bg-ink text-white" : "text-ink hover:bg-surface")}>
            {k.label}
          </Link>
        ))}
      </div>
      <div className="flex items-center justify-between gap-2">
        <Link href={link(kind, prev)} aria-label="Previous period" className="grid h-12 w-12 place-items-center rounded-xl bg-white shadow-soft hover:bg-line"><ChevronLeft className="size-6" /></Link>
        <span className="min-w-0 flex-1 px-2 text-center text-lg font-bold md:min-w-64">{period.label}</span>
        <Link href={link(kind, next)} aria-label="Next period" className="grid h-12 w-12 place-items-center rounded-xl bg-white shadow-soft hover:bg-line"><ChevronRight className="size-6" /></Link>
      </div>
    </div>
  );
}
