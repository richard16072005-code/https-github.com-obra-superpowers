import { describe, expect, it } from "vitest";
import { insuranceStatus } from "./insurance";
import { makeDate } from "./dates";

const today = makeDate(2026, 12, 1);
describe("insurance status", () => {
  it("flags expired, expiring within 30 days, and current", () => {
    expect(insuranceStatus(makeDate(2026, 11, 20), today)).toEqual({ state: "expired", days: -11 });
    expect(insuranceStatus(makeDate(2026, 12, 13), today)).toEqual({ state: "soon", days: 12 });
    expect(insuranceStatus(makeDate(2026, 12, 31), today)).toEqual({ state: "soon", days: 30 });
    expect(insuranceStatus(makeDate(2027, 1, 1), today).state).toBe("ok");
    expect(insuranceStatus(null, today).state).toBe("none");
  });
});
