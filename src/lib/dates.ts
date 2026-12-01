/**
 * Date helpers.
 *
 * Calendar dates (start, finish, invoice dates…) are stored as MIDNIGHT UTC on that day,
 * so "2 Dec 2026" is always 2 Dec 2026 no matter which timezone the server is in.
 * "Today" is worked out in the business's timezone (Sydney by default).
 *
 * Financial year runs 1 July – 30 June. FY 2026–27 = 1 Jul 2026 to 30 Jun 2027.
 */

export const BUSINESS_TIMEZONE = process.env.BUSINESS_TIMEZONE || "Australia/Sydney";

const DAY_MS = 24 * 60 * 60 * 1000;

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTHS_LONG = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

/** A calendar date as midnight UTC. Month is 1–12. */
export function makeDate(year: number, month: number, day: number): Date {
  return new Date(Date.UTC(year, month - 1, day));
}

/** Strip the time from a Date, keeping the UTC calendar day. */
export function toDateOnly(d: Date): Date {
  return makeDate(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
}

/** Today's date in the business timezone, as midnight UTC. */
export function today(now: Date = new Date(), timeZone = BUSINESS_TIMEZONE): Date {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  return makeDate(get("year"), get("month"), get("day"));
}

/** "2026-12-02" (from an <input type="date">) → Date. Returns null if invalid/empty. */
export function parseDateInput(value: string | null | undefined): Date | null {
  if (!value) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const date = makeDate(y, mo, d);
  // Reject things like 2026-02-31
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== mo - 1 || date.getUTCDate() !== d) return null;
  return date;
}

/** Date → "2026-12-02" for an <input type="date">. */
export function dateToInput(d: Date | null | undefined): string {
  if (!d) return "";
  return d.toISOString().slice(0, 10);
}

/** Date → "2 Dec 2026". Empty string for null. */
export function formatDate(d: Date | null | undefined): string {
  if (!d) return "";
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

/** Date → "2 Dec" (when the year is obvious). */
export function formatDateShort(d: Date | null | undefined): string {
  if (!d) return "";
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
}

/** Date → "Dec 2026". */
export function formatMonth(d: Date): string {
  return `${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

/** Date → "December 2026". */
export function formatMonthLong(d: Date): string {
  return `${MONTHS_LONG[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

/** Date and time → "2 Dec 2026, 3:45 pm" in the business timezone (for "raised at" stamps). */
export function formatDateTime(d: Date | null | undefined): string {
  if (!d) return "";
  const day = today(d);
  const time = new Intl.DateTimeFormat("en-AU", {
    timeZone: BUSINESS_TIMEZONE,
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(d);
  return `${formatDate(day)}, ${time.toLowerCase()}`;
}

export function addDays(d: Date, days: number): Date {
  return new Date(d.getTime() + days * DAY_MS);
}

export function addMonths(d: Date, months: number): Date {
  return makeDate(d.getUTCFullYear(), d.getUTCMonth() + 1 + months, 1);
}

/** Whole days from a to b (b − a). daysBetween(1 Dec, 4 Dec) = 3. */
export function daysBetween(a: Date, b: Date): number {
  return Math.round((toDateOnly(b).getTime() - toDateOnly(a).getTime()) / DAY_MS);
}

/** "in 12 days", "tomorrow", "today", "yesterday", "3 days ago". */
export function relativeDays(target: Date, from: Date = today()): string {
  const n = daysBetween(from, target);
  if (n === 0) return "today";
  if (n === 1) return "tomorrow";
  if (n === -1) return "yesterday";
  return n > 0 ? `in ${n} days` : `${-n} days ago`;
}

// ---------------------------------------------------------------- Periods (month, quarter, financial year)

export type Period = {
  /** First day, inclusive */
  start: Date;
  /** Day after the last day (exclusive), so `start <= date < end` */
  end: Date;
  label: string;
};

export type PeriodKind = "month" | "quarter" | "fy";

/** The year the financial year STARTS in. 15 Mar 2027 → 2026 (FY 2026–27). */
export function financialYearStart(d: Date): number {
  const y = d.getUTCFullYear();
  return d.getUTCMonth() >= 6 ? y : y - 1; // July is month index 6
}

/** "FY 2026–27" */
export function financialYearLabel(startYear: number): string {
  return `FY ${startYear}–${String((startYear + 1) % 100).padStart(2, "0")}`;
}

export function financialYear(d: Date): Period {
  const y = financialYearStart(d);
  return { start: makeDate(y, 7, 1), end: makeDate(y + 1, 7, 1), label: financialYearLabel(y) };
}

/** Financial-year quarter: Q1 = Jul–Sep, Q2 = Oct–Dec, Q3 = Jan–Mar, Q4 = Apr–Jun. */
export function financialQuarter(d: Date): Period & { quarter: 1 | 2 | 3 | 4 } {
  const fyStart = financialYearStart(d);
  const monthsIntoFy = (d.getUTCMonth() - 6 + 12) % 12;
  const quarter = (Math.floor(monthsIntoFy / 3) + 1) as 1 | 2 | 3 | 4;
  const start = addMonths(makeDate(fyStart, 7, 1), (quarter - 1) * 3);
  const end = addMonths(start, 3);
  const first = MONTHS[start.getUTCMonth()];
  const last = MONTHS[addMonths(start, 2).getUTCMonth()];
  return { start, end, quarter, label: `Q${quarter} ${financialYearLabel(fyStart)} (${first}–${last})` };
}

export function calendarMonth(d: Date): Period {
  const start = makeDate(d.getUTCFullYear(), d.getUTCMonth() + 1, 1);
  return { start, end: addMonths(start, 1), label: formatMonthLong(start) };
}

export function periodFor(kind: PeriodKind, d: Date): Period {
  if (kind === "month") return calendarMonth(d);
  if (kind === "quarter") return financialQuarter(d);
  return financialYear(d);
}

export function inPeriod(d: Date | null | undefined, p: Period): boolean {
  return !!d && d.getTime() >= p.start.getTime() && d.getTime() < p.end.getTime();
}

/** Every calendar month that overlaps a period, e.g. for "money in vs out by month" charts. */
export function monthsIn(p: Period): Period[] {
  const out: Period[] = [];
  for (let m = calendarMonth(p.start); m.start.getTime() < p.end.getTime(); m = calendarMonth(m.end)) {
    out.push(m);
  }
  return out;
}

/** "3 days overdue", "1 day overdue". */
export function overdueText(end: Date, from: Date = today()): string {
  const n = daysBetween(end, from);
  return `${n} ${n === 1 ? "day" : "days"} overdue`;
}
