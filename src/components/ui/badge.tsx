import { cn } from "@/lib/utils";

export type Tone = "neutral" | "good" | "warning" | "danger" | "info" | "brand";

const tones: Record<Tone, string> = {
  neutral: "bg-surface text-ink border-line",
  good: "bg-success-soft text-green-800 border-green-200",
  warning: "bg-warning-soft text-warning-ink border-amber-200",
  danger: "bg-danger-soft text-red-800 border-red-200",
  info: "bg-blue-50 text-blue-800 border-blue-200",
  brand: "bg-brand-soft text-brand-dark border-red-200",
};

export function Badge({ tone = "neutral", className, children }: { tone?: Tone; className?: string; children: React.ReactNode }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1 text-sm font-semibold",
        tones[tone],
        className
      )}
    >
      {children}
    </span>
  );
}
