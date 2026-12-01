import { describe, expect, it } from "vitest";
import {
  calcBudgetLines,
  calcProjectFinance,
  healthFromUsage,
  summariseVariations,
  type BudgetLineInput,
  type CostInput,
  type VariationInput,
} from "./finance";

// A simple $100,000 job: $70k trades, $10k contingency, $20k profit margin.
const lines: BudgetLineInput[] = [
  { id: "carp", category: "CARPENTRY", budgetCents: 4000000 },
  { id: "elec", category: "ELECTRICAL", budgetCents: 3000000 },
  { id: "cont", category: "CONTINGENCY", budgetCents: 1000000 },
  { id: "marg", category: "PROFIT_MARGIN", budgetCents: 2000000 },
];
const project = { contractValueCents: 10000000, status: "IN_PROGRESS" };

function finance(opts: { costs?: CostInput[]; variations?: VariationInput[]; status?: string } = {}) {
  return calcProjectFinance({
    project: { ...project, status: opts.status ?? project.status },
    lines,
    costs: opts.costs ?? [],
    variations: opts.variations ?? [],
    income: [],
  });
}

const variation = (v: Partial<VariationInput>): VariationInput => ({
  budgetLineId: "carp",
  status: "APPROVED",
  whoPays: "CLIENT",
  costCents: 500000, // $5,000
  priceCents: 575000, // $5,750 (15% markup)
  ...v,
});

describe("budget health colours", () => {
  it("is green under 80%, amber from 80% to 100%, red over 100%", () => {
    expect(healthFromUsage(7999)).toBe("good");
    expect(healthFromUsage(8000)).toBe("warning");
    expect(healthFromUsage(10000)).toBe("warning");
    expect(healthFromUsage(10001)).toBe("over");
    expect(healthFromUsage(null)).toBe("good");
  });
});

describe("budget lines", () => {
  it("adds up committed and spent per line", () => {
    const result = calcBudgetLines(
      lines,
      [
        { budgetLineId: "elec", status: "SPENT", amountCents: 1200000 },
        { budgetLineId: "elec", status: "COMMITTED", amountCents: 1650000 },
      ],
      []
    );
    const elec = result.find((l) => l.id === "elec")!;
    expect(elec.spentCents).toBe(1200000);
    expect(elec.committedCents).toBe(1650000);
    expect(elec.remainingCents).toBe(150000);
    expect(elec.usedBps).toBe(9500);
    expect(elec.health).toBe("warning");
  });

  it("an approved extra cost raises that trade's budget", () => {
    const result = calcBudgetLines(lines, [], [variation({})]);
    const carp = result.find((l) => l.id === "carp")!;
    expect(carp.originalCents).toBe(4000000);
    expect(carp.variationCents).toBe(500000);
    expect(carp.budgetCents).toBe(4500000);
  });

  it("drafts, sent and rejected extra costs don't touch the budget", () => {
    for (const status of ["DRAFT", "SENT", "REJECTED"]) {
      const carp = calcBudgetLines(lines, [], [variation({ status })]).find((l) => l.id === "carp")!;
      expect(carp.budgetCents).toBe(4000000);
    }
  });

  it("absorbing from contingency moves money from the contingency line", () => {
    const result = calcBudgetLines(lines, [], [variation({ whoPays: "CONTINGENCY", priceCents: 0 })]);
    expect(result.find((l) => l.id === "carp")!.budgetCents).toBe(4500000);
    expect(result.find((l) => l.id === "cont")!.budgetCents).toBe(500000);
    expect(result.find((l) => l.id === "marg")!.budgetCents).toBe(2000000);
  });

  it("absorbing from margin moves money from the profit margin line", () => {
    const result = calcBudgetLines(lines, [], [variation({ whoPays: "MARGIN", priceCents: 0 })]);
    expect(result.find((l) => l.id === "marg")!.budgetCents).toBe(1500000);
    expect(result.find((l) => l.id === "cont")!.budgetCents).toBe(1000000);
  });

  it("spending on a line with no budget is flagged red", () => {
    const result = calcBudgetLines(
      [{ id: "x", category: "PAINTING", budgetCents: 0 }],
      [{ budgetLineId: "x", status: "SPENT", amountCents: 100 }],
      []
    );
    expect(result[0].health).toBe("over");
  });
});

describe("forecast final profit", () => {
  it("on day one equals the profit margin line", () => {
    const f = finance();
    expect(f.forecastProfitCents).toBe(2000000);
    expect(f.forecastMarginBps).toBe(2000);
    expect(f.leftToAllocateCents).toBe(0);
  });

  it("costs within budget don't change the forecast", () => {
    const f = finance({ costs: [{ budgetLineId: "carp", status: "SPENT", amountCents: 3900000 }] });
    expect(f.forecastProfitCents).toBe(2000000);
  });

  it("going over budget on a trade reduces forecast profit", () => {
    const f = finance({
      costs: [
        { budgetLineId: "carp", status: "SPENT", amountCents: 3500000 },
        { budgetLineId: "carp", status: "COMMITTED", amountCents: 1000000 }, // $45k vs $40k budget
      ],
    });
    expect(f.forecastProfitCents).toBe(1500000);
  });

  it("a client-paid extra cost adds its markup to profit", () => {
    const f = finance({ variations: [variation({})] });
    expect(f.revenueCents).toBe(10575000);
    expect(f.forecastProfitCents).toBe(2075000); // +$750 markup
  });

  it("an extra cost absorbed from contingency leaves profit unchanged", () => {
    const f = finance({ variations: [variation({ whoPays: "CONTINGENCY", priceCents: 0 })] });
    expect(f.forecastProfitCents).toBe(2000000);
  });

  it("an extra cost absorbed from margin reduces profit by its cost", () => {
    const f = finance({ variations: [variation({ whoPays: "MARGIN", priceCents: 0 })] });
    expect(f.forecastProfitCents).toBe(1500000);
  });

  it("a pending extra cost doesn't count until approved", () => {
    const f = finance({ variations: [variation({ status: "SENT" })] });
    expect(f.forecastProfitCents).toBe(2000000);
  });

  it("invoiced and paid extra costs still count", () => {
    expect(finance({ variations: [variation({ status: "INVOICED" })] }).forecastProfitCents).toBe(2075000);
    expect(finance({ variations: [variation({ status: "PAID" })] }).forecastProfitCents).toBe(2075000);
  });

  it("costs not linked to a budget line still count", () => {
    const f = finance({ costs: [{ budgetLineId: null, status: "SPENT", amountCents: 100000 }] });
    expect(f.forecastProfitCents).toBe(1900000);
  });

  it("a completed job's forecast is its actual result (unused budget released)", () => {
    const f = finance({
      status: "COMPLETE",
      costs: [
        { budgetLineId: "carp", status: "SPENT", amountCents: 3800000 },
        { budgetLineId: "elec", status: "SPENT", amountCents: 3100000 },
      ],
    });
    expect(f.forecastCostCents).toBe(6900000);
    expect(f.forecastProfitCents).toBe(3100000);
  });
});

describe("finished jobs", () => {
  it("don't show amber warnings, only real overspends", () => {
    const f = finance({
      status: "COMPLETE",
      costs: [
        { budgetLineId: "carp", status: "SPENT", amountCents: 3900000 }, // 97.5%: amber on a live job
        { budgetLineId: "elec", status: "SPENT", amountCents: 3100000 }, // over budget
      ],
    });
    expect(f.lines.find((l) => l.id === "carp")!.health).toBe("good");
    expect(f.lines.find((l) => l.id === "elec")!.health).toBe("over");
    expect(f.budgetHealth).toBe("good"); // 70k of 80k overall
  });
  it("live jobs still warn at 80%", () => {
    const f = finance({ costs: [{ budgetLineId: "carp", status: "SPENT", amountCents: 3900000 }] });
    expect(f.lines.find((l) => l.id === "carp")!.health).toBe("warning");
  });
});

describe("money in / gross profit", () => {
  it("separates invoiced from received, and gross profit = invoiced − spent", () => {
    const f = calcProjectFinance({
      project,
      lines,
      costs: [
        { budgetLineId: "carp", status: "SPENT", amountCents: 2000000 },
        { budgetLineId: "elec", status: "COMMITTED", amountCents: 500000 },
      ],
      variations: [],
      income: [
        { amountCents: 3000000, datePaid: new Date() },
        { amountCents: 1000000, datePaid: null },
      ],
    });
    expect(f.invoicedCents).toBe(4000000);
    expect(f.receivedCents).toBe(3000000);
    expect(f.outstandingCents).toBe(1000000);
    expect(f.spentCents).toBe(2000000);
    expect(f.committedCents).toBe(500000);
    expect(f.grossProfitCents).toBe(2000000);
    expect(f.grossMarginBps).toBe(5000);
  });
});

describe("extra-cost summary", () => {
  it("totals raised, approved, pending, passed on and absorbed", () => {
    const s = summariseVariations([
      variation({ status: "PAID" }),
      variation({ status: "SENT", costCents: 100000, priceCents: 115000 }),
      variation({ status: "APPROVED", whoPays: "CONTINGENCY", costCents: 200000, priceCents: 0 }),
      variation({ status: "REJECTED", costCents: 999900, priceCents: 1149885 }),
      variation({ status: "DRAFT", costCents: 50000, priceCents: 57500 }),
    ]);
    expect(s.count).toBe(5);
    expect(s.raisedCostCents).toBe(850000);
    expect(s.approvedCount).toBe(2);
    expect(s.approvedPriceCents).toBe(575000);
    expect(s.pendingCount).toBe(1);
    expect(s.pendingPriceCents).toBe(115000);
    expect(s.passedOnCostCents).toBe(500000);
    expect(s.absorbedCostCents).toBe(200000);
  });
});
