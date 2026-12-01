import { describe, expect, it } from "vitest";
import { buildAlerts } from "./alerts";
import { makeDate } from "./dates";

const today = makeDate(2026, 12, 1);
const line = (category: string, budget: number, used: number) => ({
  category, budgetCents: budget, spentCents: used, committedCents: 0, usedBps: budget ? Math.round((used / budget) * 10000) : null,
});
const project = (over: object = {}) => ({
  id: "p1", name: "Smith St Reno", status: "IN_PROGRESS", forecastProfitCents: 100,
  lines: [line("ELECTRICAL", 1850000, 1757500), line("PLUMBING", 100, 50), line("PLASTERING", 100, 120), line("PROFIT_MARGIN", 100, 0)],
  ...over,
});

describe("home alerts", () => {
  it("speaks plain English, like the brief's examples", () => {
    const a = buildAlerts(
      [project()],
      [{ name: "Plastering", projectId: "p2", projectName: "Unit 4", endDate: makeDate(2026, 11, 28), done: false }],
      [{ id: "t1", businessName: "ABC Plumbing", insuranceExpiry: makeDate(2026, 12, 13) }],
      today
    ).map((x) => x.text);
    expect(a).toContain("Electrical on Smith St Reno is 95% of budget");
    expect(a).toContain("Plastering on Unit 4 is 3 days overdue");
    expect(a).toContain("ABC Plumbing's insurance expires in 12 days");
    expect(a).toContain("Plastering on Smith St Reno is over budget (120%)");
    expect(a.some((t) => t.startsWith("Plumbing"))).toBe(false); // 50% is fine
  });
  it("puts real problems first", () => {
    const a = buildAlerts([project()], [], [{ id: "t", businessName: "X", insuranceExpiry: makeDate(2026, 11, 20) }], today);
    expect(a[0].level).toBe("danger");
    expect(a.at(-1)!.level).toBe("warning");
    expect(a.map((x) => x.text)).toContain("X's insurance expired 11 days ago");
  });
  it("ignores finished and quoted jobs, done stages and stages due today", () => {
    expect(buildAlerts([project({ status: "COMPLETE" }), project({ status: "QUOTED" })], [], [], today)).toEqual([]);
    expect(buildAlerts([], [
      { name: "A", projectId: "p", projectName: "P", endDate: makeDate(2026, 11, 1), done: true },
      { name: "B", projectId: "p", projectName: "P", endDate: today, done: false },
    ], [], today)).toEqual([]);
  });
  it("flags a forecast loss", () => {
    expect(buildAlerts([project({ forecastProfitCents: -1, lines: [] })], [], [], today)[0].text).toBe("Smith St Reno is forecast to make a loss");
  });
  it("uses '1 day' not '1 days'", () => {
    expect(buildAlerts([], [{ name: "A", projectId: "p", projectName: "P", endDate: makeDate(2026, 11, 30), done: false }], [], today)[0].text).toBe("A on P is 1 day overdue");
  });
});
