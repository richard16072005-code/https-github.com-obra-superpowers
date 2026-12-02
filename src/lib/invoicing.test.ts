import { describe, expect, it } from "vitest";
import { billStatus, formatBsb, invoiceNumber, invoiceStatus, invoiceTotals, isValidBsb } from "./invoicing";
import { makeDate } from "./dates";

const today = makeDate(2026, 12, 2);

describe("invoice totals", () => {
  it("adds the lines, then GST on the subtotal", () => {
    const t = invoiceTotals([{ amountCents: 4960000 }, { amountCents: 787750 }]);
    expect(t.subtotalCents).toBe(5747750);
    expect(t.gstCents).toBe(574775);
    expect(t.totalCents).toBe(6322525); // $63,225.25 inc GST
  });
  it("rounds GST to the cent once, on the subtotal", () => {
    const t = invoiceTotals([{ amountCents: 5 }, { amountCents: 5 }]);
    expect(t.gstCents).toBe(1);
    expect(t.totalCents).toBe(11);
  });
  it("handles an empty invoice and a different GST rate", () => {
    expect(invoiceTotals([]).totalCents).toBe(0);
    expect(invoiceTotals([{ amountCents: 100000 }], 0).totalCents).toBe(100000);
  });
});

describe("invoice status", () => {
  const due = makeDate(2026, 12, 1);
  it("draft until sent, then sent / overdue / paid", () => {
    expect(invoiceStatus({ status: "DRAFT", dueDate: due, paidDate: null }, today)).toBe("draft");
    expect(invoiceStatus({ status: "SENT", dueDate: makeDate(2026, 12, 2), paidDate: null }, today)).toBe("sent"); // due today isn't overdue
    expect(invoiceStatus({ status: "SENT", dueDate: due, paidDate: null }, today)).toBe("overdue");
    expect(invoiceStatus({ status: "PAID", dueDate: due, paidDate: today }, today)).toBe("paid");
  });
});

describe("bill status", () => {
  it("owing, due soon (7 days), overdue, paid", () => {
    expect(billStatus({ dueDate: makeDate(2026, 12, 20), paidDate: null }, today)).toBe("owing");
    expect(billStatus({ dueDate: makeDate(2026, 12, 9), paidDate: null }, today)).toBe("due-soon");
    expect(billStatus({ dueDate: makeDate(2026, 12, 1), paidDate: null }, today)).toBe("overdue");
    expect(billStatus({ dueDate: makeDate(2026, 12, 1), paidDate: today }, today)).toBe("paid");
    expect(billStatus({ dueDate: null, paidDate: null }, today)).toBe("owing");
  });
});

describe("numbers and bank details", () => {
  it("formats invoice numbers", () => {
    expect(invoiceNumber(7)).toBe("INV-0007");
    expect(invoiceNumber(12345)).toBe("INV-12345");
  });
  it("checks and formats BSBs", () => {
    expect(isValidBsb("062-000")).toBe(true);
    expect(isValidBsb("062000")).toBe(true);
    expect(isValidBsb("06200")).toBe(false);
    expect(formatBsb("062000")).toBe("062-000");
  });
});

import { billBadge } from "./invoicing";
describe("bill labels", () => {
  it("reads in plain English", () => {
    expect(billBadge({ dueDate: makeDate(2026, 12, 9), paidDate: null }, today)).toEqual({ text: "Due 9 Dec", tone: "warning" });
    expect(billBadge({ dueDate: makeDate(2026, 12, 30), paidDate: null }, today)).toEqual({ text: "Due 30 Dec", tone: "neutral" });
    expect(billBadge({ dueDate: makeDate(2026, 11, 29), paidDate: null }, today)).toEqual({ text: "3 days overdue", tone: "danger" });
    expect(billBadge({ dueDate: makeDate(2026, 12, 1), paidDate: null }, today)).toEqual({ text: "1 day overdue", tone: "danger" });
    expect(billBadge({ dueDate: makeDate(2026, 11, 29), paidDate: makeDate(2026, 11, 28) }, today)).toEqual({ text: "Paid 28 Nov", tone: "good" });
    expect(billBadge({ dueDate: null, paidDate: null }, today)).toEqual({ text: "Not paid yet", tone: "neutral" });
  });
});
