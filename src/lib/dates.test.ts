import { describe, expect, it } from "vitest";
import {
  addDays,
  daysBetween,
  financialQuarter,
  financialYear,
  formatDate,
  makeDate,
  monthsIn,
  parseDateInput,
  relativeDays,
  today,
} from "./dates";

describe("formatDate", () => {
  it("shows dates as 2 Dec 2026", () => {
    expect(formatDate(makeDate(2026, 12, 2))).toBe("2 Dec 2026");
    expect(formatDate(makeDate(2027, 1, 15))).toBe("15 Jan 2027");
    expect(formatDate(null)).toBe("");
  });
});

describe("parseDateInput", () => {
  it("reads <input type=date> values", () => {
    expect(parseDateInput("2026-12-02")?.toISOString()).toBe("2026-12-02T00:00:00.000Z");
    expect(parseDateInput("2026-02-31")).toBeNull();
    expect(parseDateInput("")).toBeNull();
  });
});

describe("today (business timezone)", () => {
  it("uses the Sydney date, not the server's", () => {
    // 2 pm UTC on 1 Dec is already 2 Dec in Sydney (AEDT, UTC+11)
    expect(formatDate(today(new Date("2026-12-01T14:00:00Z"), "Australia/Sydney"))).toBe("2 Dec 2026");
  });
});

describe("day maths", () => {
  it("counts days and describes them", () => {
    const d = makeDate(2026, 12, 1);
    expect(daysBetween(d, makeDate(2026, 12, 13))).toBe(12);
    expect(formatDate(addDays(d, 31))).toBe("1 Jan 2027");
    expect(relativeDays(makeDate(2026, 12, 13), d)).toBe("in 12 days");
    expect(relativeDays(makeDate(2026, 11, 28), d)).toBe("3 days ago");
  });
});

describe("financial year (July–June)", () => {
  it("July starts a new financial year", () => {
    const fy = financialYear(makeDate(2026, 7, 1));
    expect(fy.label).toBe("FY 2026–27");
    expect(formatDate(fy.start)).toBe("1 Jul 2026");
    expect(formatDate(fy.end)).toBe("1 Jul 2027"); // exclusive
  });
  it("June belongs to the previous financial year", () => {
    expect(financialYear(makeDate(2027, 6, 30)).label).toBe("FY 2026–27");
    expect(financialYear(makeDate(2026, 6, 30)).label).toBe("FY 2025–26");
  });
  it("quarters run Jul–Sep, Oct–Dec, Jan–Mar, Apr–Jun", () => {
    expect(financialQuarter(makeDate(2026, 8, 15)).quarter).toBe(1);
    expect(financialQuarter(makeDate(2026, 12, 1)).label).toBe("Q2 FY 2026–27 (Oct–Dec)");
    expect(financialQuarter(makeDate(2027, 2, 1)).quarter).toBe(3);
    expect(formatDate(financialQuarter(makeDate(2027, 5, 20)).start)).toBe("1 Apr 2027");
  });
  it("a financial year has 12 months", () => {
    expect(monthsIn(financialYear(makeDate(2026, 12, 1)))).toHaveLength(12);
  });
});
