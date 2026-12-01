import { Check, X } from "lucide-react";
import { progressSteps } from "@/lib/variation-flow";
import { cn } from "@/lib/utils";

const ORDER = ["DRAFT", "SENT", "APPROVED", "REJECTED", "INVOICED", "PAID"];

/** Draft → Sent to Client → Approved / Rejected → Invoiced → Paid, as a visual bar. */
export function VariationProgress({ status, whoPays }: { status: string; whoPays: string }) {
  const steps = progressSteps(status, whoPays);
  const currentIdx = steps.findIndex((s) => s.key === status);
  return (
    <ol className="flex w-full items-start" aria-label="Progress">
      {steps.map((s, i) => {
        const done = i < currentIdx || (i === currentIdx && (status === "PAID" || (whoPays !== "CLIENT" && status === "APPROVED")));
        const current = i === currentIdx;
        const rejected = s.key === "REJECTED";
        return (
          <li key={s.key} className="relative flex flex-1 flex-col items-center text-center">
            {i > 0 && <span className={cn("absolute right-1/2 top-5 h-1 w-full -translate-y-1/2", i <= currentIdx ? (rejected ? "bg-danger" : "bg-success") : "bg-line")} aria-hidden />}
            <span
              className={cn(
                "relative z-10 grid h-10 w-10 place-items-center rounded-full border-4 text-sm font-bold",
                rejected && current ? "border-danger bg-danger text-white" : done ? "border-success bg-success text-white" : current ? "border-brand bg-white text-brand" : "border-line bg-white text-muted"
              )}
              aria-current={current ? "step" : undefined}
            >
              {rejected && current ? <X className="size-5" /> : done ? <Check className="size-5" /> : i + 1}
            </span>
            <span className={cn("mt-2 px-1 text-sm font-semibold leading-tight", current ? "text-ink" : "text-muted")}>{s.label}</span>
          </li>
        );
      })}
      <span className="sr-only">Current step: {ORDER.includes(status) ? status.toLowerCase() : status}</span>
    </ol>
  );
}
