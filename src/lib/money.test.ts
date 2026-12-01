import { describe, expect, it } from "vitest";
import {
  addGst,
  applyMarkup,
  bpsToInput,
  centsToInput,
  divRound,
  formatMoney,
  formatMoneyShort,
  formatPercent,
  gstInside,
  gstOn,
  marginBps,
  markupAmount,
  parseMoney,
  parsePercent,
  percentOf,
  removeGst,
  shareBps,
  splitByBps,
  sumCents,
} from "./money";

describe("divRound (integer rounding, half away from zero)", () => {
  it("rounds halves away from zero", () => {
    expect(divRound(5, 2)).toBe(3);
    expect(divRound(-5, 2)).toBe(-3);
    expect(divRound(15, 10)).toBe(2);
    expect(divRound(14, 10)).toBe(1);
  });
  it("handles exact division and negatives", () => {
    expect(divRound(10, 5)).toBe(2);
    expect(divRound(-7, 3)).toBe(-2);
    expect(divRound(7, -3)).toBe(-2);
  });
  it("refuses floats and divide-by-zero", () => {
    expect(() => divRound(1.5, 2)).toThrow();
    expect(() => divRound(1, 0)).toThrow();
  });
});

describe("percentOf", () => {
  it("takes a percentage in basis points", () => {
    expect(percentOf(10000, 1000)).toBe(1000); // 10% of $100 = $10
    expect(percentOf(1245000, 1500)).toBe(186750); // 15% of $12,450 = $1,867.50
    expect(percentOf(333, 1000)).toBe(33); // 33.3c → 33c
    expect(percentOf(335, 1000)).toBe(34); // 33.5c → 34c
  });
});

describe("GST (10%)", () => {
  it("calculates GST on an ex-GST amount", () => {
    expect(gstOn(100000)).toBe(10000); // $1,000 → $100 GST
    expect(gstOn(1245000)).toBe(124500); // $12,450 → $1,245 GST
    expect(gstOn(5)).toBe(1); // 0.5c rounds up
    expect(gstOn(4)).toBe(0);
    expect(gstOn(0)).toBe(0);
  });

  it("adds GST", () => {
    expect(addGst(100000)).toBe(110000);
    expect(addGst(1245000)).toBe(1369500); // $12,450.00 → $13,695.00
    expect(addGst(19999)).toBe(21999); // $199.99 → $219.99 (GST $20.00, rounded from $19.999)
  });

  it("removes GST from an inc-GST total", () => {
    expect(removeGst(110000)).toBe(100000);
    expect(removeGst(1369500)).toBe(1245000);
    expect(removeGst(10000)).toBe(9091); // $100 inc → $90.91 ex
  });

  it("ex + GST inside always adds back to inc exactly", () => {
    for (const inc of [1, 99, 10000, 12345, 999999, 1369500, 7777777]) {
      expect(removeGst(inc) + gstInside(inc)).toBe(inc);
    }
  });

  it("supports a different GST rate from Settings", () => {
    expect(gstOn(100000, 1500)).toBe(15000);
    expect(addGst(100000, 0)).toBe(100000);
  });

  it("handles credits (negative amounts)", () => {
    expect(gstOn(-100000)).toBe(-10000);
    expect(addGst(-5)).toBe(-6);
  });
});

describe("markup", () => {
  it("adds markup to a cost to get the price to the client", () => {
    expect(markupAmount(100000, 1500)).toBe(15000);
    expect(applyMarkup(100000, 1500)).toBe(115000); // $1,000 + 15% = $1,150
    expect(applyMarkup(685000, 1500)).toBe(787750); // $6,850 + 15% = $7,877.50
    expect(applyMarkup(333, 1500)).toBe(383); // 49.95c markup → 50c
  });
  it("0% markup leaves the cost unchanged", () => {
    expect(applyMarkup(123456, 0)).toBe(123456);
  });
  it("supports fractional percentages", () => {
    expect(applyMarkup(100000, 1250)).toBe(112500); // 12.5%
  });
});

describe("margin (profit as a share of the selling price)", () => {
  it("is not the same as markup", () => {
    expect(marginBps(115000, 100000)).toBe(1304); // 15% markup = 13.04% margin
  });
  it("calculates common cases", () => {
    expect(marginBps(100000, 80000)).toBe(2000); // 20%
    expect(marginBps(24800000, 22450000)).toBe(948); // $248k job, $224.5k cost → 9.48%
    expect(marginBps(100000, 100000)).toBe(0);
  });
  it("goes negative on a loss", () => {
    expect(marginBps(100000, 120000)).toBe(-2000);
  });
  it("is null with no revenue", () => {
    expect(marginBps(0, 5000)).toBeNull();
  });
});

describe("shareBps", () => {
  it("gives % of budget used", () => {
    expect(shareBps(1757500, 1850000)).toBe(9500); // 95%
    expect(shareBps(0, 1000)).toBe(0);
    expect(shareBps(1000, 0)).toBeNull();
  });
});

describe("sumCents", () => {
  it("adds exactly (no 0.1 + 0.2 problems)", () => {
    expect(sumCents([10, 20])).toBe(30);
    expect(sumCents([])).toBe(0);
    expect(() => sumCents([0.1, 0.2])).toThrow();
  });
});

describe("splitByBps (budget templates)", () => {
  it("pieces always add up to the total", () => {
    const total = 24800000;
    const shares = [400, 1700, 750, 950, 650, 1150, 450, 600, 1250, 150, 1000, 950];
    const parts = splitByBps(total, shares);
    expect(sumCents(parts)).toBe(total);
    expect(parts[0]).toBe(992000); // 4% of $248,000
  });
  it("handles awkward amounts", () => {
    const parts = splitByBps(100, [3333, 3333, 3334]);
    expect(parts).toEqual([33, 33, 34]);
    expect(sumCents(splitByBps(1, [5000, 5000]))).toBe(1);
  });
  it("partial templates allocate only their share", () => {
    expect(sumCents(splitByBps(100000, [2500, 2500]))).toBe(50000);
  });
  it("rejects more than 100%", () => {
    expect(() => splitByBps(100, [6000, 6000])).toThrow();
  });
});

describe("formatting", () => {
  it("formats money as $12,450.00", () => {
    expect(formatMoney(1245000)).toBe("$12,450.00");
    expect(formatMoney(5)).toBe("$0.05");
    expect(formatMoney(0)).toBe("$0.00");
    expect(formatMoney(-50000)).toBe("-$500.00");
    expect(formatMoney(123456789)).toBe("$1,234,567.89");
  });
  it("formats short money for charts", () => {
    expect(formatMoneyShort(95000)).toBe("$950");
    expect(formatMoneyShort(1250000)).toBe("$12.5k");
    expect(formatMoneyShort(24800000)).toBe("$248k");
    expect(formatMoneyShort(125000000)).toBe("$1.3m");
    expect(formatMoneyShort(-1250000)).toBe("-$12.5k");
  });
  it("formats percentages", () => {
    expect(formatPercent(1304)).toBe("13.0%");
    expect(formatPercent(1250)).toBe("12.5%");
    expect(formatPercent(9500, 0)).toBe("95%");
    expect(formatPercent(-2000)).toBe("-20.0%");
    expect(formatPercent(null)).toBe("–");
  });
});

describe("parsing what people type", () => {
  it("parses money without floats", () => {
    expect(parseMoney("12450")).toBe(1245000);
    expect(parseMoney("12,450.5")).toBe(1245050);
    expect(parseMoney("$12,450.50")).toBe(1245050);
    expect(parseMoney(" 1 200 ")).toBe(120000);
    expect(parseMoney("0.1")).toBe(10);
    expect(parseMoney(".05")).toBe(5);
    expect(parseMoney("-500")).toBe(-50000);
  });
  it("rejects nonsense", () => {
    expect(parseMoney("")).toBeNull();
    expect(parseMoney("abc")).toBeNull();
    expect(parseMoney("12.345")).toBeNull();
    expect(parseMoney("1.2.3")).toBeNull();
    expect(parseMoney(null)).toBeNull();
  });
  it("parses percentages", () => {
    expect(parsePercent("15")).toBe(1500);
    expect(parsePercent("12.5%")).toBe(1250);
    expect(parsePercent("abc")).toBeNull();
  });
  it("round-trips form values", () => {
    expect(centsToInput(1245050)).toBe("12450.50");
    expect(centsToInput(1245000)).toBe("12450");
    expect(parseMoney(centsToInput(1245050))).toBe(1245050);
    expect(bpsToInput(1500)).toBe("15");
    expect(bpsToInput(1250)).toBe("12.5");
    expect(bpsToInput(1234)).toBe("12.34");
    expect(parsePercent(bpsToInput(1250))).toBe(1250);
  });
});
