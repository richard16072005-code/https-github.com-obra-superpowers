/**
 * Budget rules shared by the screen (live feedback) and the server (final check).
 * Pure functions, tested in budget-rules.test.ts.
 */
import { BPS_PER_100_PERCENT, divRound, sumCents, type Bps, type Cents } from "./money";

/** contract − sum(lines). 0 = fully allocated; positive = still to allocate; negative = over-allocated. */
export function leftToAllocate(contract: Cents, lines: Cents[]): Cents {
  return contract - sumCents(lines);
}

/**
 * Turn a project's budget lines into template percentages (bps) that add up to exactly 100%.
 * Rounding differences go to the biggest line.
 */
export function linesToTemplateBps(lines: Cents[]): Bps[] {
  const total = sumCents(lines);
  if (total <= 0) return lines.map(() => 0);
  const bps = lines.map((l) => divRound(l * BPS_PER_100_PERCENT, total));
  const diff = BPS_PER_100_PERCENT - bps.reduce((a, b) => a + b, 0);
  if (diff !== 0) {
    const biggest = lines.indexOf(Math.max(...lines));
    bps[biggest] += diff;
  }
  return bps;
}
