import { Label } from "@/components/ui/label";
import { HelpTip } from "@/components/shared/help-tip";

/** One form field: label above, optional "?" tip, the input, a hint and any error, in one column. */
export function Field({
  label,
  htmlFor,
  help,
  hint,
  error,
  optional,
  children,
}: {
  label: string;
  htmlFor?: string;
  help?: React.ReactNode;
  hint?: React.ReactNode;
  error?: string;
  optional?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div>
      <Label htmlFor={htmlFor}>
        {label}
        {optional && <span className="font-normal text-muted">(optional)</span>}
        {help && <HelpTip>{help}</HelpTip>}
      </Label>
      {children}
      {hint && !error && <p className="mt-1.5 text-sm text-muted">{hint}</p>}
      {error && (
        <p className="mt-1.5 text-sm font-semibold text-danger" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

/** "More details" fold for optional fields. */
export function MoreDetails({ children, open }: { children: React.ReactNode; open?: boolean }) {
  return (
    <details className="group rounded-xl border-2 border-line" open={open}>
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between px-4 text-base font-semibold [&::-webkit-details-marker]:hidden">
        More details
        <span className="text-muted transition-transform duration-200 group-open:rotate-180" aria-hidden>
          ▾
        </span>
      </summary>
      <div className="space-y-5 border-t-2 border-line p-4">{children}</div>
    </details>
  );
}
