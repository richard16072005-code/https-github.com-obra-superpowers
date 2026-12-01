import { describe, expect, it } from "vitest";
import { canMove, isEditable, nextSteps, previousStep, progressSteps } from "./variation-flow";

describe("extra cost steps (client pays)", () => {
  it("goes Draft → Sent → Approved/Rejected → Invoiced → Paid", () => {
    expect(nextSteps("DRAFT", "CLIENT")).toEqual(["SENT"]);
    expect(nextSteps("SENT", "CLIENT")).toEqual(["APPROVED", "REJECTED"]);
    expect(nextSteps("APPROVED", "CLIENT")).toEqual(["INVOICED"]);
    expect(nextSteps("INVOICED", "CLIENT")).toEqual(["PAID"]);
    expect(nextSteps("PAID", "CLIENT")).toEqual([]);
    expect(nextSteps("REJECTED", "CLIENT")).toEqual([]);
  });
  it("can't skip steps", () => {
    expect(canMove("DRAFT", "APPROVED", "CLIENT", false)).toBe(false);
    expect(canMove("SENT", "PAID", "CLIENT", true)).toBe(false);
  });
  it("can undo one step back", () => {
    expect(previousStep("PAID", "CLIENT", true)).toBe("INVOICED");
    expect(previousStep("REJECTED", "CLIENT", true)).toBe("SENT");
    expect(canMove("APPROVED", "SENT", "CLIENT", true)).toBe(true);
  });
  it("shows five steps on the progress bar", () => {
    expect(progressSteps("SENT", "CLIENT").map((s) => s.key)).toEqual(["DRAFT", "SENT", "APPROVED", "INVOICED", "PAID"]);
    expect(progressSteps("REJECTED", "CLIENT").map((s) => s.key)).toEqual(["DRAFT", "SENT", "REJECTED"]);
  });
});

describe("extra cost steps (we absorb it)", () => {
  it("can be approved straight from Draft, and has nothing to invoice", () => {
    expect(nextSteps("DRAFT", "CONTINGENCY")).toContain("APPROVED");
    expect(nextSteps("APPROVED", "MARGIN")).toEqual([]);
    expect(progressSteps("DRAFT", "CONTINGENCY").map((s) => s.key)).toEqual(["DRAFT", "APPROVED"]);
  });
  it("undo goes back to Draft unless it was sent", () => {
    expect(previousStep("APPROVED", "CONTINGENCY", false)).toBe("DRAFT");
    expect(previousStep("APPROVED", "CONTINGENCY", true)).toBe("SENT");
  });
});

describe("editing", () => {
  it("is only allowed before the client decides", () => {
    expect(isEditable("DRAFT")).toBe(true);
    expect(isEditable("SENT")).toBe(true);
    expect(isEditable("APPROVED")).toBe(false);
  });
});
