import { INSURANCE_WARNING_DAYS } from "./constants";
import { daysBetween } from "./dates";

export type InsuranceState = "none" | "ok" | "soon" | "expired";

/** Is a trade's insurance current? "soon" = expires within 30 days. */
export function insuranceStatus(expiry: Date | null | undefined, today: Date): { state: InsuranceState; days: number | null } {
  if (!expiry) return { state: "none", days: null };
  const days = daysBetween(today, expiry);
  if (days < 0) return { state: "expired", days };
  if (days <= INSURANCE_WARNING_DAYS) return { state: "soon", days };
  return { state: "ok", days };
}
