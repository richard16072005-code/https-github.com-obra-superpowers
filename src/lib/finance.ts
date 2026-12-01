/**
 * Project money calculations: budget lines, extra costs (variations), profit and forecast.
 * Pure functions only (no database), so they can be unit-tested. See finance.test.ts.
 *
 * HOW APPROVED EXTRA COSTS CHANGE THE NUMBERS
 * An extra cost counts once it's Approved (and stays counted when Invoiced / Paid).
 *  - Client pays:       revenue goes up by the PRICE (cost + markup); the trade's budget goes up by the COST.
 *                       → forecast profit goes up by the markup.
 *  - From contingency:  the trade's budget goes up by the cost; the Contingency line goes down by the same.
 *                       → forecast profit unchanged (that's what contingency is for).
 *  - From our profit:   the trade's budget goes up by the cost; the Profit Margin line goes down by the same.
 *                       → forecast profit goes down by the cost.
 * These adjustments are calculated, never written into the stored budget, so rejecting or
 * deleting an extra cost can't leave the budget wrong.
 *
 * FORECAST FINAL PROFIT
 *   Forecast revenue = contract value + approved extra costs the client pays for
 *   Forecast cost    = for every budget line except Profit Margin:
 *                        the BIGGER of (its budget) or (spent + committed so far)
 *                      + any costs not linked to a budget line
 *                      (unused contingency is counted as a cost until the job is Complete)
 *   Forecast profit  = forecast revenue − forecast cost
 * When a project is COMPLETE there's nothing left to come, so forecast cost = actual spent + committed,
 * and budget lines only go red (over budget), never amber.
 * Result: on day one, forecast profit = the Profit Margin line. It then moves as real costs
 * come in over budget, or as extra costs are approved.
 */

import { APPROVED_VARIATION_STATUSES, BUDGET_OVER_BPS, BUDGET_WARNING_BPS } from "./constants";
import { marginBps, shareBps, sumCents, type Bps, type Cents } from "./money";

// ---------------------------------------------------------------- inputs (the minimum we need from the DB)

export type BudgetLineInput = { id: string; category: string; budgetCents: Cents };
export type CostInput = { budgetLineId: string | null; status: string; amountCents: Cents };
export type VariationInput = {
  budgetLineId: string | null;
  status: string;
  whoPays: string;
  costCents: Cents;
  priceCents: Cents;
};
export type IncomeInput = { amountCents: Cents; datePaid: Date | null };
export type ProjectInput = { contractValueCents: Cents; status: string };

// ---------------------------------------------------------------- helpers

export function isApproved(v: { status: string }): boolean {
  return (APPROVED_VARIATION_STATUSES as readonly string[]).includes(v.status);
}

export type Health = "good" | "warning" | "over";

/** Green under 80% used, amber from 80% to 100%, red when over 100%. */
export function healthFromUsage(usedBps: Bps | null): Health {
  if (usedBps === null) return "good";
  if (usedBps > BUDGET_OVER_BPS) return "over";
  if (usedBps >= BUDGET_WARNING_BPS) return "warning";
  return "good";
}

// ---------------------------------------------------------------- budget lines

export type BudgetLineResult = {
  id: string;
  category: string;
  /** What was budgeted when the budget was set */
  originalCents: Cents;
  /** + / − from approved extra costs */
  variationCents: Cents;
  /** original + variation adjustment */
  budgetCents: Cents;
  /** Quotes accepted / orders placed, not invoiced yet */
  committedCents: Cents;
  /** Invoices received */
  spentCents: Cents;
  /** budget − (committed + spent). Negative = over budget. */
  remainingCents: Cents;
  /** (committed + spent) as a share of budget, in bps. null if no budget. */
  usedBps: Bps | null;
  health: Health;
};

export function calcBudgetLines(
  lines: BudgetLineInput[],
  costs: CostInput[],
  variations: VariationInput[]
): BudgetLineResult[] {
  const contingency = lines.find((l) => l.category === "CONTINGENCY");
  const margin = lines.find((l) => l.category === "PROFIT_MARGIN");

  const adjustment = new Map<string, Cents>();
  const bump = (id: string | undefined | null, by: Cents) => {
    if (!id) return;
    adjustment.set(id, (adjustment.get(id) ?? 0) + by);
  };

  for (const v of variations) {
    if (!isApproved(v)) continue;
    bump(v.budgetLineId, v.costCents);
    if (v.whoPays === "CONTINGENCY") bump(contingency?.id, -v.costCents);
    if (v.whoPays === "MARGIN") bump(margin?.id, -v.costCents);
  }

  return lines.map((line) => {
    const lineCosts = costs.filter((c) => c.budgetLineId === line.id);
    const committedCents = sumCents(lineCosts.filter((c) => c.status === "COMMITTED").map((c) => c.amountCents));
    const spentCents = sumCents(lineCosts.filter((c) => c.status === "SPENT").map((c) => c.amountCents));
    const variationCents = adjustment.get(line.id) ?? 0;
    const budgetCents = line.budgetCents + variationCents;
    const used = committedCents + spentCents;
    const usedBps = line.category === "PROFIT_MARGIN" ? null : shareBps(used, budgetCents);
    return {
      id: line.id,
      category: line.category,
      originalCents: line.budgetCents,
      variationCents,
      budgetCents,
      committedCents,
      spentCents,
      remainingCents: budgetCents - used,
      usedBps,
      health:
        line.category === "PROFIT_MARGIN"
          ? budgetCents < 0
            ? "over"
            : "good"
          : budgetCents === 0 && used > 0
            ? "over"
            : healthFromUsage(usedBps),
    };
  });
}

// ---------------------------------------------------------------- whole-project summary

export type ProjectFinance = {
  /** Contract value as signed */
  contractCents: Cents;
  /** Prices of approved extra costs the client pays for */
  approvedVariationRevenueCents: Cents;
  /** contract + approved client-paid extras */
  revenueCents: Cents;

  /** Sum of all budget lines incl. contingency and margin (as originally set) */
  budgetTotalCents: Cents;
  /** contract value − budget total. Should be 0 when the budget is fully allocated. */
  leftToAllocateCents: Cents;

  // Money In
  invoicedCents: Cents;
  receivedCents: Cents;
  outstandingCents: Cents;

  // Money Out
  spentCents: Cents;
  committedCents: Cents;

  /** Actuals so far: invoiced − spent */
  grossProfitCents: Cents;
  grossMarginBps: Bps | null;

  forecastCostCents: Cents;
  forecastProfitCents: Cents;
  forecastMarginBps: Bps | null;

  /** All cost lines (not margin): (spent + committed) ÷ budget */
  budgetUsedBps: Bps | null;
  budgetHealth: Health;

  lines: BudgetLineResult[];
};

export function calcProjectFinance(input: {
  project: ProjectInput;
  lines: BudgetLineInput[];
  costs: CostInput[];
  variations: VariationInput[];
  income: IncomeInput[];
}): ProjectFinance {
  const { project, costs, variations, income } = input;
  const complete = project.status === "COMPLETE";
  // On a finished job, being close to budget isn't a warning any more; only overspends are.
  const calm = (h: Health): Health => (complete && h === "warning" ? "good" : h);
  const lines = calcBudgetLines(input.lines, costs, variations).map((l) => ({ ...l, health: calm(l.health) }));
  const lineIds = new Set(input.lines.map((l) => l.id));

  const approved = variations.filter(isApproved);
  const approvedVariationRevenueCents = sumCents(
    approved.filter((v) => v.whoPays === "CLIENT").map((v) => v.priceCents)
  );
  const revenueCents = project.contractValueCents + approvedVariationRevenueCents;

  const budgetTotalCents = sumCents(input.lines.map((l) => l.budgetCents));

  const invoicedCents = sumCents(income.map((i) => i.amountCents));
  const receivedCents = sumCents(income.filter((i) => i.datePaid).map((i) => i.amountCents));

  const spentCents = sumCents(costs.filter((c) => c.status === "SPENT").map((c) => c.amountCents));
  const committedCents = sumCents(costs.filter((c) => c.status === "COMMITTED").map((c) => c.amountCents));

  // Costs and approved extras that aren't linked to any budget line still count.
  const unlinkedCosts = costs.filter((c) => !c.budgetLineId || !lineIds.has(c.budgetLineId));
  const unlinkedCostCents = sumCents(unlinkedCosts.map((c) => c.amountCents));
  const unlinkedVariationCents = sumCents(
    approved.filter((v) => !v.budgetLineId || !lineIds.has(v.budgetLineId)).map((v) => v.costCents)
  );

  const costLines = lines.filter((l) => l.category !== "PROFIT_MARGIN");
  let forecastCostCents: Cents;
  if (project.status === "COMPLETE") {
    forecastCostCents = spentCents + committedCents;
  } else {
    forecastCostCents =
      sumCents(costLines.map((l) => Math.max(l.budgetCents, l.spentCents + l.committedCents))) +
      Math.max(unlinkedCostCents, unlinkedVariationCents);
  }
  const forecastProfitCents = revenueCents - forecastCostCents;

  const costBudget = sumCents(costLines.map((l) => l.budgetCents));
  const costUsed = sumCents(costLines.map((l) => l.spentCents + l.committedCents));
  const budgetUsedBps = shareBps(costUsed, costBudget);

  return {
    contractCents: project.contractValueCents,
    approvedVariationRevenueCents,
    revenueCents,
    budgetTotalCents,
    leftToAllocateCents: project.contractValueCents - budgetTotalCents,
    invoicedCents,
    receivedCents,
    outstandingCents: invoicedCents - receivedCents,
    spentCents,
    committedCents,
    grossProfitCents: invoicedCents - spentCents,
    grossMarginBps: marginBps(invoicedCents, spentCents),
    forecastCostCents,
    forecastProfitCents,
    forecastMarginBps: marginBps(revenueCents, forecastCostCents),
    budgetUsedBps,
    budgetHealth: calm(healthFromUsage(budgetUsedBps)),
    lines,
  };
}

// ---------------------------------------------------------------- extra-cost summary (per project)

export type VariationSummary = {
  count: number;
  /** Everything raised except rejected: cost */
  raisedCostCents: Cents;
  /** Approved / invoiced / paid */
  approvedCount: number;
  approvedPriceCents: Cents;
  /** Sent to client, waiting on a decision */
  pendingCount: number;
  pendingPriceCents: Cents;
  /** Approved, paid by the client: cost passed on */
  passedOnCostCents: Cents;
  /** Approved, absorbed by us (contingency or margin): cost */
  absorbedCostCents: Cents;
};

export function summariseVariations(variations: VariationInput[]): VariationSummary {
  const notRejected = variations.filter((v) => v.status !== "REJECTED");
  const approved = variations.filter(isApproved);
  const pending = variations.filter((v) => v.status === "SENT");
  return {
    count: variations.length,
    raisedCostCents: sumCents(notRejected.map((v) => v.costCents)),
    approvedCount: approved.length,
    approvedPriceCents: sumCents(approved.map((v) => v.priceCents)),
    pendingCount: pending.length,
    pendingPriceCents: sumCents(pending.map((v) => v.priceCents)),
    passedOnCostCents: sumCents(approved.filter((v) => v.whoPays === "CLIENT").map((v) => v.costCents)),
    absorbedCostCents: sumCents(approved.filter((v) => v.whoPays !== "CLIENT").map((v) => v.costCents)),
  };
}
