import { describe, expect, it } from "vitest";
import { chartMonths, companyPnl, pnlFor } from "./pnl";
import { calendarMonth, financialQuarter, financialYear, makeDate } from "./dates";

const income = [
  { amountCents: 100000, dateRaised: makeDate(2026, 11, 24), datePaid: makeDate(2026, 12, 1) },
  { amountCents: 50000, dateRaised: makeDate(2026, 12, 2), datePaid: null },
  { amountCents: 20000, dateRaised: makeDate(2026, 6, 30), datePaid: makeDate(2026, 7, 2) }, // last FY
];
const costs = [
  { amountCents: 30000, date: makeDate(2026, 12, 1), status: "SPENT" },
  { amountCents: 99999, date: makeDate(2026, 12, 1), status: "COMMITTED" },
  { amountCents: 10000, date: makeDate(2026, 11, 30), status: "SPENT" },
];

describe("period profit & loss", () => {
  it("counts invoices by date raised, payments by date paid, costs by date (spent only)", () => {
    const dec = pnlFor(income, costs, calendarMonth(makeDate(2026, 12, 15)));
    expect(dec.invoicedCents).toBe(50000);
    expect(dec.receivedCents).toBe(100000);
    expect(dec.spentCents).toBe(30000);
    expect(dec.profitCents).toBe(20000);
    expect(dec.marginBps).toBe(4000);
  });
  it("uses the July–June financial year", () => {
    const fy = pnlFor(income, costs, financialYear(makeDate(2026, 12, 1)));
    expect(fy.invoicedCents).toBe(150000); // the 30 Jun invoice belongs to last FY
    expect(fy.receivedCents).toBe(120000); // …but its payment on 2 Jul is this FY
    expect(fy.spentCents).toBe(40000);
  });
  it("quarters are Oct–Dec for December", () => {
    const q = pnlFor(income, costs, financialQuarter(makeDate(2026, 12, 1)));
    expect(q.invoicedCents).toBe(150000);
  });
  it("adds projects up to a company total", () => {
    const r = companyPnl(
      [
        { id: "a", name: "A", income, costs },
        { id: "b", name: "B", income: [], costs: [{ amountCents: 5000, date: makeDate(2026, 12, 5), status: "SPENT" }] },
      ],
      calendarMonth(makeDate(2026, 12, 1))
    );
    expect(r.total.spentCents).toBe(35000);
    expect(r.byProject[1].profitCents).toBe(-5000);
    expect(r.byProject[1].marginBps).toBeNull();
  });
  it("charts 6 months for a month, all months for a year", () => {
    expect(chartMonths("month", calendarMonth(makeDate(2026, 12, 1))).map((m) => m.label)[0]).toBe("July 2026");
    expect(chartMonths("fy", financialYear(makeDate(2026, 12, 1)))).toHaveLength(12);
  });
});
