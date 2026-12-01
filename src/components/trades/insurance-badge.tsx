import { ShieldAlert, ShieldCheck, ShieldX, ShieldQuestion } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { formatDate, today } from "@/lib/dates";
import { insuranceStatus } from "@/lib/insurance";

export function InsuranceBadge({ expiry }: { expiry: Date | null }) {
  const { state, days } = insuranceStatus(expiry, today());
  if (state === "none")
    return (
      <Badge tone="neutral">
        <ShieldQuestion className="size-4" aria-hidden /> No insurance date
      </Badge>
    );
  if (state === "expired")
    return (
      <Badge tone="danger">
        <ShieldX className="size-4" aria-hidden /> Insurance expired {formatDate(expiry)}
      </Badge>
    );
  if (state === "soon")
    return (
      <Badge tone="warning">
        <ShieldAlert className="size-4" aria-hidden /> Insurance expires in {days} {days === 1 ? "day" : "days"}
      </Badge>
    );
  return (
    <Badge tone="good">
      <ShieldCheck className="size-4" aria-hidden /> Insured until {formatDate(expiry)}
    </Badge>
  );
}
