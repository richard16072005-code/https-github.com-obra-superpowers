/**
 * ALL money maths for Casava Construction Hub lives here.
 *
 * Rules:
 *  - Amounts are whole numbers of cents (integers). $12,450.00 → 1245000. Never floats.
 *  - Amounts are stored EXCLUDING GST. GST is added only for display/invoices.
 *  - Percentages are basis points (bps): 10% = 1000, 15% = 1500, 2.5% = 250.
 *  - Rounding is "half away from zero" to the nearest cent (the way a calculator rounds).
 *
 * Every function here is covered by src/lib/money.test.ts.
 */

export type Cents = number;
export type Bps = number;

export const BPS_PER_100_PERCENT = 10_000;
export const DEFAULT_GST_BPS: Bps = 1000; // 10%

// ------------------------------------------------------------------ guards

/** Throw if a value isn't a whole number of cents within the safe integer range. */
export function assertCents(value: number, label = "amount"): asserts value is Cents {
  if (!Number.isSafeInteger(value)) {
    throw new Error(`${label} must be a whole number of cents, got ${value}`);
  }
}

// ------------------------------------------------------------------ integer rounding

/**
 * Integer division rounded half away from zero, using only integer operations.
 * divRound(5, 2) = 3, divRound(-5, 2) = -3, divRound(4, 3) = 1.
 */
export function divRound(numerator: number, denominator: number): number {
  assertCents(numerator, "numerator");
  assertCents(denominator, "denominator");
  if (denominator === 0) throw new Error("Cannot divide by zero");
  const negative = numerator < 0 !== denominator < 0;
  const n = Math.abs(numerator);
  const d = Math.abs(denominator);
  const quotient = Math.floor(n / d); // exact for safe integers
  const rest = n - quotient * d;
  const rounded = rest * 2 >= d ? quotient + 1 : quotient;
  return negative ? -rounded : rounded;
}

/** `bps` percent of an amount, rounded to the nearest cent. percentOf(10000, 1000) = 1000 (10% of $100). */
export function percentOf(amount: Cents, bps: Bps): Cents {
  assertCents(amount);
  assertCents(bps, "percentage");
  return divRound(amount * bps, BPS_PER_100_PERCENT);
}

// ------------------------------------------------------------------ GST

/** GST payable on an ex-GST amount. */
export function gstOn(exGst: Cents, gstBps: Bps = DEFAULT_GST_BPS): Cents {
  return percentOf(exGst, gstBps);
}

/** Ex-GST → inc-GST. */
export function addGst(exGst: Cents, gstBps: Bps = DEFAULT_GST_BPS): Cents {
  return exGst + gstOn(exGst, gstBps);
}

/** Inc-GST → ex-GST (e.g. when someone types in a total off a receipt). */
export function removeGst(incGst: Cents, gstBps: Bps = DEFAULT_GST_BPS): Cents {
  assertCents(incGst);
  return divRound(incGst * BPS_PER_100_PERCENT, BPS_PER_100_PERCENT + gstBps);
}

/** GST component inside an inc-GST amount. Always ex + gst = inc exactly. */
export function gstInside(incGst: Cents, gstBps: Bps = DEFAULT_GST_BPS): Cents {
  return incGst - removeGst(incGst, gstBps);
}

// ------------------------------------------------------------------ markup & margin

/** Markup dollars added on top of a cost. */
export function markupAmount(cost: Cents, markupBps: Bps): Cents {
  return percentOf(cost, markupBps);
}

/** Cost + markup = price to client (ex-GST). applyMarkup($1,000, 15%) = $1,150. */
export function applyMarkup(cost: Cents, markupBps: Bps): Cents {
  return cost + markupAmount(cost, markupBps);
}

/**
 * Margin = profit as a share of the SELLING price (not of cost).
 * Returns basis points, rounded. margin($1,150 revenue, $1,000 cost) = 1304 bps (13.04%),
 * whereas the markup on that job was 15%.
 * Returns null when there's no revenue (margin is meaningless).
 */
export function marginBps(revenue: Cents, cost: Cents): Bps | null {
  assertCents(revenue);
  assertCents(cost);
  if (revenue === 0) return null;
  return divRound((revenue - cost) * BPS_PER_100_PERCENT, revenue);
}

/** What share `part` is of `whole`, in bps (e.g. % of budget used). null when whole is 0. */
export function shareBps(part: Cents, whole: Cents): Bps | null {
  assertCents(part);
  assertCents(whole);
  if (whole === 0) return null;
  return divRound(part * BPS_PER_100_PERCENT, whole);
}

// ------------------------------------------------------------------ totals & splits

export function sumCents(values: readonly Cents[]): Cents {
  let total = 0;
  for (const v of values) {
    assertCents(v);
    total += v;
  }
  assertCents(total, "total");
  return total;
}

/**
 * Split a total across percentages so the pieces ALWAYS add up exactly
 * (largest-remainder method). Used when applying a budget template to a contract value.
 * If the percentages add up to less than 100%, the pieces add up to that share of the total.
 */
export function splitByBps(total: Cents, shares: readonly Bps[]): Cents[] {
  assertCents(total);
  if (total < 0) throw new Error("Cannot split a negative amount");
  const shareTotal = shares.reduce((a, b) => a + b, 0);
  if (shareTotal > BPS_PER_100_PERCENT) throw new Error("Percentages add up to more than 100%");
  if (shareTotal === 0) return shares.map(() => 0);

  const target = percentOf(total, shareTotal);
  const exact = shares.map((s) => {
    const n = total * s;
    const floor = Math.floor(n / BPS_PER_100_PERCENT);
    return { floor, rest: n - floor * BPS_PER_100_PERCENT };
  });
  const result = exact.map((e) => e.floor);
  let leftover = target - sumCents(result);
  const order = exact.map((e, i) => ({ i, r: e.rest })).sort((a, b) => b.r - a.r || a.i - b.i);
  for (let k = 0; leftover > 0; k++, leftover--) {
    result[order[k % order.length].i] += 1;
  }
  return result;
}

// ------------------------------------------------------------------ display & input

const DOLLARS = new Intl.NumberFormat("en-AU", { maximumFractionDigits: 0 });

/** 1245000 → "$12,450.00"; -50000 → "-$500.00". No floating point involved. */
export function formatMoney(cents: Cents): string {
  assertCents(cents);
  const sign = cents < 0 ? "-" : "";
  const abs = Math.abs(cents);
  const dollars = Math.floor(abs / 100);
  const c = abs % 100;
  return `${sign}$${DOLLARS.format(dollars)}.${String(c).padStart(2, "0")}`;
}

/** Short form for charts and small labels: $950, $12.5k, $1.2m. Display only. */
export function formatMoneyShort(cents: Cents): string {
  assertCents(cents);
  const sign = cents < 0 ? "-" : "";
  const dollars = Math.round(Math.abs(cents) / 100);
  if (dollars >= 1_000_000) return `${sign}$${trimZero(divRound(dollars, 100_000) / 10)}m`;
  if (dollars >= 1_000) return `${sign}$${trimZero(divRound(dollars, 100) / 10)}k`;
  return `${sign}$${dollars}`;
}

function trimZero(n: number): string {
  return n.toFixed(1).replace(/\.0$/, "");
}

/** bps → "12.5%" (1 decimal by default) or "13%" with decimals = 0. "–" for null. */
export function formatPercent(bps: Bps | null, decimals: 0 | 1 = 1): string {
  if (bps === null) return "–";
  if (decimals === 0) return `${divRound(bps, 100)}%`;
  const tenths = divRound(bps, 10); // 1234 bps → 123 tenths of a percent
  const sign = tenths < 0 ? "-" : "";
  const abs = Math.abs(tenths);
  return `${sign}${Math.floor(abs / 10)}.${abs % 10}%`;
}

/**
 * Turn what someone typed into cents, without floats.
 * Accepts "12450", "12,450.5", "$12,450.50", " 1 200 ", "-500", ".5".
 * Returns null if it isn't a valid amount (more than 2 decimals, letters, etc.).
 */
export function parseMoney(input: string | number | null | undefined): Cents | null {
  if (input === null || input === undefined) return null;
  const text = String(input).trim().replace(/^AUD/i, "").replace(/[$,\s]/g, "");
  return parseFixed2(text);
}

/** "12.5" or "12.5%" → 1250 bps. Returns null if invalid. Up to 2 decimal places. */
export function parsePercent(input: string | number | null | undefined): Bps | null {
  if (input === null || input === undefined) return null;
  return parseFixed2(String(input).trim().replace(/%$/, "").trim());
}

/** Parse a decimal number with up to 2 decimal places into an integer ×100. */
function parseFixed2(text: string): number | null {
  const match = /^(-)?(\d*)(?:\.(\d{0,2}))?$/.exec(text);
  if (!match) return null;
  const [, minus, whole, frac = ""] = match;
  if (whole === "" && frac === "") return null;
  const value = Number(whole || "0") * 100 + Number(frac.padEnd(2, "0"));
  if (!Number.isSafeInteger(value)) return null;
  return minus ? -value : value;
}

/** Cents → plain editable text for a form field: 1245050 → "12450.50", 1245000 → "12450". */
export function centsToInput(cents: Cents | null | undefined): string {
  if (cents === null || cents === undefined) return "";
  const sign = cents < 0 ? "-" : "";
  const abs = Math.abs(cents);
  const c = abs % 100;
  return `${sign}${Math.floor(abs / 100)}${c ? "." + String(c).padStart(2, "0") : ""}`;
}

/** Bps → plain editable text: 1500 → "15", 1250 → "12.5", 1234 → "12.34". */
export function bpsToInput(bps: Bps | null | undefined): string {
  if (bps === null || bps === undefined) return "";
  const sign = bps < 0 ? "-" : "";
  const abs = Math.abs(bps);
  const frac = abs % 100;
  const fracText = frac === 0 ? "" : "." + String(frac).padStart(2, "0").replace(/0$/, "");
  return `${sign}${Math.floor(abs / 100)}${fracText}`;
}
