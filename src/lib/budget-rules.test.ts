import { describe, expect, it } from "vitest";
import { leftToAllocate, linesToTemplateBps } from "./budget-rules";

describe("left to allocate", () => {
  it("is zero when the budget adds up to the contract", () => {
    expect(leftToAllocate(24800000, [20000000, 4800000])).toBe(0);
  });
  it("shows what's still to allocate, or how much over", () => {
    expect(leftToAllocate(100000, [60000])).toBe(40000);
    expect(leftToAllocate(100000, [60000, 50000])).toBe(-10000);
  });
});

describe("saving a budget as a template", () => {
  it("percentages always add up to 100%", () => {
    const bps = linesToTemplateBps([950000, 4200000, 1850000, 2400000, 1650000, 2800000, 1100000, 1450000, 3100000, 420000, 2480000, 2400000]);
    expect(bps.reduce((a, b) => a + b, 0)).toBe(10000);
    expect(bps[10]).toBe(1000); // contingency was exactly 10%
  });
  it("handles thirds", () => {
    const bps = linesToTemplateBps([100, 100, 100]);
    expect(bps.reduce((a, b) => a + b, 0)).toBe(10000);
  });
  it("an empty budget gives all zeros", () => {
    expect(linesToTemplateBps([0, 0])).toEqual([0, 0]);
  });
});
