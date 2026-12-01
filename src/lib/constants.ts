/**
 * Fixed lists used across the app, with their plain-English labels.
 * The database stores the CODE (left); people only ever see the LABEL.
 */

// ---------------------------------------------------------------- Budget categories / trade types

export const BUDGET_CATEGORIES = [
  { code: "DEMOLITION", label: "Demolition" },
  { code: "CARPENTRY", label: "Carpentry" },
  { code: "ELECTRICAL", label: "Electrical" },
  { code: "PLUMBING", label: "Plumbing" },
  { code: "PLASTERING", label: "Plastering" },
  { code: "JOINERY", label: "Joinery" },
  { code: "PAINTING", label: "Painting" },
  { code: "FLOORING", label: "Flooring" },
  { code: "MATERIALS", label: "Materials" },
  { code: "EQUIPMENT_HIRE", label: "Equipment Hire" },
  { code: "CONTINGENCY", label: "Contingency" },
  { code: "PROFIT_MARGIN", label: "Profit Margin" },
] as const;

export type BudgetCategory = (typeof BUDGET_CATEGORIES)[number]["code"];

/** Contingency and Profit Margin aren't trades; they're special budget lines. */
export const SPECIAL_CATEGORIES: BudgetCategory[] = ["CONTINGENCY", "PROFIT_MARGIN"];

/** Categories a trade (subcontractor/supplier) can be. */
export const TRADE_TYPES = BUDGET_CATEGORIES.filter((c) => !SPECIAL_CATEGORIES.includes(c.code));

export function categoryLabel(code: string): string {
  return BUDGET_CATEGORIES.find((c) => c.code === code)?.label ?? code;
}

// ---------------------------------------------------------------- Projects

export const PROJECT_STATUSES = [
  { code: "QUOTED", label: "Quoted" },
  { code: "WON", label: "Won" },
  { code: "IN_PROGRESS", label: "In Progress" },
  { code: "ON_HOLD", label: "On Hold" },
  { code: "COMPLETE", label: "Complete" },
] as const;

export type ProjectStatus = (typeof PROJECT_STATUSES)[number]["code"];

/** Projects that count as "active" on the dashboard. */
export const ACTIVE_PROJECT_STATUSES: ProjectStatus[] = ["WON", "IN_PROGRESS", "ON_HOLD"];

export function projectStatusLabel(code: string): string {
  return PROJECT_STATUSES.find((s) => s.code === code)?.label ?? code;
}

/** Colours given to projects on the calendar (readable with white text). */
export const PROJECT_COLOURS = [
  "#2563EB", // blue
  "#7C3AED", // purple
  "#0D9488", // teal
  "#DB2777", // pink
  "#EA580C", // orange
  "#4F46E5", // indigo
  "#0891B2", // cyan
  "#65A30D", // lime
  "#9333EA", // violet
  "#B45309", // brown
];

// ---------------------------------------------------------------- Extra costs (variations)

export const VARIATION_STATUSES = [
  { code: "DRAFT", label: "Draft" },
  { code: "SENT", label: "Sent to Client" },
  { code: "APPROVED", label: "Approved" },
  { code: "REJECTED", label: "Rejected" },
  { code: "INVOICED", label: "Invoiced" },
  { code: "PAID", label: "Paid" },
] as const;

export type VariationStatus = (typeof VARIATION_STATUSES)[number]["code"];

/** Once approved, a variation changes the budget and forecast (and stays counted when invoiced/paid). */
export const APPROVED_VARIATION_STATUSES: VariationStatus[] = ["APPROVED", "INVOICED", "PAID"];
/** Waiting on the client. */
export const PENDING_VARIATION_STATUSES: VariationStatus[] = ["SENT"];

export function variationStatusLabel(code: string): string {
  return VARIATION_STATUSES.find((s) => s.code === code)?.label ?? code;
}

export const VARIATION_REASONS = [
  { code: "UNFORESEEN", label: "Unforeseen site condition", example: "e.g. rotten subfloor, hidden asbestos, out-of-level slab" },
  { code: "CLIENT_REQUEST", label: "Client request", example: "e.g. the client changed their mind or wants something extra" },
  { code: "DESIGN_CHANGE", label: "Design change", example: "e.g. the architect or engineer changed the plans" },
  { code: "COUNCIL", label: "Council / compliance", example: "e.g. council or certifier requires extra work" },
  { code: "REWORK", label: "Rework / error", example: "e.g. something needs redoing" },
] as const;

export function variationReasonLabel(code: string): string {
  return VARIATION_REASONS.find((r) => r.code === code)?.label ?? code;
}

export const WHO_PAYS = [
  { code: "CLIENT", label: "The client", hint: "We charge the client: cost plus markup." },
  { code: "CONTINGENCY", label: "We absorb it, from contingency", hint: "Comes out of the project's contingency money. Profit is unchanged." },
  { code: "MARGIN", label: "We absorb it, from our profit", hint: "Comes straight out of the project's profit." },
] as const;

export type WhoPays = (typeof WHO_PAYS)[number]["code"];

export function whoPaysLabel(code: string): string {
  return WHO_PAYS.find((w) => w.code === code)?.label ?? code;
}

/** VAR-001 style number. */
export function variationNumber(n: number): string {
  return `VAR-${String(n).padStart(3, "0")}`;
}

// ---------------------------------------------------------------- Money Out / Money In

export const COST_TYPES = [
  { code: "TRADE_INVOICE", label: "Trade invoice" },
  { code: "MATERIALS", label: "Materials" },
  { code: "HIRE", label: "Equipment hire" },
  { code: "OTHER", label: "Other" },
] as const;

export function costTypeLabel(code: string): string {
  return COST_TYPES.find((t) => t.code === code)?.label ?? code;
}

export const COST_STATUSES = [
  { code: "COMMITTED", label: "Committed", hint: "Quote accepted or order placed, but no invoice yet" },
  { code: "SPENT", label: "Spent", hint: "Invoice received" },
] as const;

export type CostStatus = (typeof COST_STATUSES)[number]["code"];

export const INCOME_TYPES = [
  { code: "DEPOSIT", label: "Deposit" },
  { code: "PROGRESS_CLAIM", label: "Progress claim" },
  { code: "VARIATION", label: "Extra cost (variation) invoice" },
  { code: "FINAL", label: "Final claim" },
  { code: "OTHER", label: "Other" },
] as const;

export function incomeTypeLabel(code: string): string {
  return INCOME_TYPES.find((t) => t.code === code)?.label ?? code;
}

// ---------------------------------------------------------------- Warnings

/** Budget lines turn amber at 80% used and red when over 100%. */
export const BUDGET_WARNING_BPS = 8000;
export const BUDGET_OVER_BPS = 10000;
/** Flag trade insurance expiring within this many days. */
export const INSURANCE_WARNING_DAYS = 30;
/** "Coming up" window on the Home page. */
export const COMING_UP_DAYS = 14;
