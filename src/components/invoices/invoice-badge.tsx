import { Badge } from "@/components/ui/badge";
import { INVOICE_STATE_LABEL, type InvoiceState } from "@/lib/invoicing";

const tone = { draft: "neutral", sent: "info", overdue: "danger", paid: "good" } as const;

export function InvoiceBadge({ state, overdueText }: { state: InvoiceState; overdueText?: string }) {
  return <Badge tone={tone[state]}>{state === "overdue" && overdueText ? overdueText : INVOICE_STATE_LABEL[state]}</Badge>;
}
