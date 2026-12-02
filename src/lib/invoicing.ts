/**
 * Client invoices and bills to pay. Pure functions, tested in invoicing.test.ts.
 */
import { DEFAULT_GST_BPS, gstOn, sumCents, type Bps, type Cents } from "./money";
import { daysBetween, formatDateShort } from "./dates";

/** Subtotal (ex GST), GST worked out once on the subtotal, and total (inc GST). */
export function invoiceTotals(lines: { amountCents: Cents }[], gstBps: Bps = DEFAULT_GST_BPS) {
  const subtotalCents = sumCents(lines.map((l) => l.amountCents));
  const gstCents = gstOn(subtotalCents, gstBps);
  return { subtotalCents, gstCents, totalCents: subtotalCents + gstCents };
}

export type InvoiceState = "draft" | "sent" | "overdue" | "paid";

export function invoiceStatus(inv: { status: string; dueDate: Date; paidDate: Date | null }, today: Date): InvoiceState {
  if (inv.status === "PAID" || inv.paidDate) return "paid";
  if (inv.status === "DRAFT") return "draft";
  return inv.dueDate < today ? "overdue" : "sent";
}

export const INVOICE_STATE_LABEL: Record<InvoiceState, string> = {
  draft: "Draft",
  sent: "Sent, not paid yet",
  overdue: "Overdue",
  paid: "Paid",
};

/** Bills: due within this many days counts as "due soon". */
export const BILL_DUE_SOON_DAYS = 7;

export type BillState = "paid" | "overdue" | "due-soon" | "owing";

export function billStatus(bill: { dueDate: Date | null; paidDate: Date | null }, today: Date): BillState {
  if (bill.paidDate) return "paid";
  if (!bill.dueDate) return "owing";
  if (bill.dueDate < today) return "overdue";
  return daysBetween(today, bill.dueDate) <= BILL_DUE_SOON_DAYS ? "due-soon" : "owing";
}

export function invoiceNumber(n: number): string {
  return `INV-${String(n).padStart(4, "0")}`;
}

export function isValidBsb(input: string): boolean {
  return /^\d{3}-?\d{3}$/.test(input.trim());
}

export function formatBsb(input: string): string {
  const d = input.replace(/\D/g, "");
  return d.length === 6 ? `${d.slice(0, 3)}-${d.slice(3)}` : input.trim();
}

/** "Paid 28 Nov" / "Due 9 Dec" / "3 days overdue", with a colour. */
export function billBadge(bill: { dueDate: Date | null; paidDate: Date | null }, today: Date): { text: string; tone: "good" | "warning" | "danger" | "neutral" } {
  const state = billStatus(bill, today);
  if (state === "paid") return { text: `Paid ${formatDateShort(bill.paidDate)}`, tone: "good" };
  if (!bill.dueDate) return { text: "Not paid yet", tone: "neutral" };
  if (state === "overdue") {
    const n = daysBetween(bill.dueDate, today);
    return { text: `${n} ${n === 1 ? "day" : "days"} overdue`, tone: "danger" };
  }
  return { text: `Due ${formatDateShort(bill.dueDate)}`, tone: state === "due-soon" ? "warning" : "neutral" };
}
