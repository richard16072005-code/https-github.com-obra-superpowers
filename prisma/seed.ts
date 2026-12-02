/**
 * Sample data so every page has something to look at.
 *
 *   npm run db:seed            → only runs on an EMPTY database (protects real data)
 *   npm run db:seed -- --force → WIPES all projects, trades, costs etc. and reloads the samples
 *
 * Three projects, relative to early December 2026:
 *  1. Henderson Kitchen & Bathroom: COMPLETE (Mar–May 2026)
 *  2. Smith St Renovation: IN PROGRESS, five extra costs at different steps,
 *     plastering 3 days overdue, electrical at 95% of budget
 *  3. Nguyen Granny Flat: WON, starts Jan 2027
 *
 * Phone numbers are from the ranges ACMA reserves for fiction; emails use .example domains.
 */
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";
import { applyMarkup } from "../src/lib/money";
import { addDays, makeDate } from "../src/lib/dates";
import { BUDGET_CATEGORIES, PROJECT_COLOURS } from "../src/lib/constants";

const db = new PrismaClient();

export const SAMPLE_PASSWORD = "Casava2026!";
const d = makeDate;
const $ = (dollars: number) => Math.round(dollars * 100); // sample data only: whole/half dollar literals

/** Make a valid-format ABN (passes the ATO checksum) from a 9-digit seed. */
function abn(seed: number): string {
  const weights = [10, 1, 3, 5, 7, 9, 11, 13, 15, 17, 19];
  const tail = String(seed).padStart(9, "0").split("").map(Number);
  for (let a = 1; a <= 9; a++) {
    for (let b = 0; b <= 9; b++) {
      const digits = [a - 1, b, ...tail];
      const sum = digits.reduce((s, n, i) => s + n * weights[i], 0);
      if (sum % 89 === 0) {
        const s = `${a}${b}${tail.join("")}`;
        return `${s.slice(0, 2)} ${s.slice(2, 5)} ${s.slice(5, 8)} ${s.slice(8)}`;
      }
    }
  }
  return abn(seed + 1);
}

async function wipe() {
  await db.invoiceLine.deleteMany();
  await db.incomeEntry.deleteMany();
  await db.invoice.deleteMany();
  await db.variationPhoto.deleteMany();
  await db.projectFile.deleteMany();
  await db.incomeEntry.deleteMany();
  await db.costEntry.deleteMany();
  await db.variation.deleteMany();
  await db.stage.deleteMany();
  await db.budgetLine.deleteMany();
  await db.project.deleteMany();
  await db.trade.deleteMany();
  await db.templateLine.deleteMany();
  await db.budgetTemplate.deleteMany();
}

async function main() {
  const force = process.argv.includes("--force");
  const existing = await db.project.count();
  if (existing > 0 && !force) {
    console.log(
      `There are already ${existing} projects in the database, so sample data was NOT loaded.\n` +
        `To wipe everything and reload the samples, run: npm run db:seed -- --force`
    );
    return;
  }
  await wipe();

  // ------------------------------------------------------------ users
  const passwordHash = await bcrypt.hash(SAMPLE_PASSWORD, 10);
  const userData = [
    { name: "Daniel Casava", email: "owner@casava.com.au", role: "OWNER" },
    { name: "Priya Nair", email: "pm@casava.com.au", role: "PROJECT_MANAGER" },
    { name: "Karen Walsh", email: "admin@casava.com.au", role: "ADMIN" },
  ];
  const users: Record<string, string> = {};
  for (const u of userData) {
    const user = await db.user.upsert({
      where: { email: u.email },
      update: { name: u.name, role: u.role, passwordHash, active: true },
      create: { ...u, passwordHash },
    });
    users[u.role] = user.id;
  }
  const owner = users.OWNER;
  const pm = users.PROJECT_MANAGER;

  // ------------------------------------------------------------ company settings
  const sampleCompany = {
    abn: abn(551_204_337), address: "Sydney NSW", email: "office@casava.example",
    bankAccountName: "Casava Construction Pty Ltd", bankBsb: "123-456", bankAccountNumber: "1234 5678",
  };
  const current = await db.companySettings.findUnique({ where: { id: 1 } });
  if (current) {
    const fill = Object.fromEntries(Object.entries(sampleCompany).filter(([k]) => !current[k as keyof typeof current]));
    if (Object.keys(fill).length) await db.companySettings.update({ where: { id: 1 }, data: fill });
  }
  await db.companySettings.upsert({
    where: { id: 1 },
    update: {},
    create: {
      id: 1,
      companyName: "Casava Construction",
      gstRateBps: 1000,
      defaultMarkupBps: 1500,
      defaultContingencyBps: 1000,
      ...sampleCompany,
    },
  });

  // ------------------------------------------------------------ trades
  const tradeData = [
    { key: "demo", businessName: "Southside Demolition", tradeType: "DEMOLITION", contactName: "Gary Pollard", phone: "0491 570 006", email: "gary@southsidedemolition.example", insuranceExpiry: d(2027, 6, 30) },
    { key: "asbestos", businessName: "SafeAir Asbestos Removal", tradeType: "DEMOLITION", contactName: "Michelle Tan", phone: "0491 570 156", email: "jobs@safeair.example", insuranceExpiry: d(2027, 3, 15) },
    { key: "carp", businessName: "Hartley Carpentry", tradeType: "CARPENTRY", contactName: "Ben Hartley", phone: "0491 570 157", email: "ben@hartleycarpentry.example", insuranceExpiry: d(2027, 8, 31) },
    // Insurance expires in 12 days → shows a warning
    { key: "elec", businessName: "Brightline Electrical", tradeType: "ELECTRICAL", contactName: "Sam Okafor", phone: "0491 570 158", email: "sam@brightline.example", insuranceExpiry: d(2026, 12, 13) },
    { key: "plumb", businessName: "ABC Plumbing", tradeType: "PLUMBING", contactName: "Tony Russo", phone: "0491 570 159", email: "office@abcplumbing.example", insuranceExpiry: d(2027, 4, 20) },
    // Insurance EXPIRED → shows a red flag
    { key: "plaster", businessName: "Smooth Walls Plastering", tradeType: "PLASTERING", contactName: "Leo Fernandez", phone: "0491 570 110", email: "leo@smoothwalls.example", insuranceExpiry: d(2026, 11, 20) },
    { key: "join", businessName: "Oakcraft Joinery", tradeType: "JOINERY", contactName: "Hannah Price", phone: "0491 570 313", email: "hannah@oakcraft.example", insuranceExpiry: d(2027, 2, 28) },
    { key: "paint", businessName: "Coastal Painting Co", tradeType: "PAINTING", contactName: "Josh Kelly", phone: "0491 570 737", email: "josh@coastalpainting.example", insuranceExpiry: d(2027, 5, 31) },
    { key: "floor", businessName: "FloorTech Flooring", tradeType: "FLOORING", contactName: "Raj Patel", phone: "0491 571 266", email: "raj@floortech.example", insuranceExpiry: d(2027, 9, 30) },
    { key: "supplies", businessName: "Bayside Building Supplies", tradeType: "MATERIALS", contactName: "Accounts team", phone: "(02) 5550 0110", email: "accounts@baysidesupplies.example", insuranceExpiry: null },
    { key: "hire", businessName: "Metro Equipment Hire", tradeType: "EQUIPMENT_HIRE", contactName: "Kim Lee", phone: "(02) 5550 0111", email: "bookings@metrohire.example", insuranceExpiry: null },
  ];
  const t: Record<string, string> = {};
  for (const [i, { key, ...data }] of tradeData.entries()) {
    const bank = { bankAccountName: data.businessName, bankBsb: `1${String(i).padStart(2, "0")}-${String(200 + i * 37).padStart(3, "0")}`, bankAccountNumber: `${4100 + i * 13} ${String(5000 + i * 271).padStart(4, "0")}` };
    const trade = await db.trade.create({ data: { ...data, ...bank, abn: abn(318_204_550 + i * 7_919) } });
    t[key] = trade.id;
  }

  // ------------------------------------------------------------ client invoices (INV-0001…) with their Money In entries
  let invoiceNo = 0;
  async function invoice(projectId: string, issue: Date, lines: [string, number, string?][], paid: Date | null, draft = false) {
    invoiceNo += 1;
    const ref = `INV-${String(invoiceNo).padStart(4, "0")}`;
    const status = draft ? "DRAFT" : paid ? "PAID" : "SENT";
    const inv = await db.invoice.create({
      data: {
        number: invoiceNo, projectId, status, issueDate: issue, dueDate: addDays(issue, 14), sentAt: draft ? null : issue, paidDate: paid,
        lines: { create: lines.map(([description, dollars, variationId], i) => ({ description, amountCents: $(dollars), variationId, sortOrder: i })) },
      },
    });
    if (!draft) {
      await db.incomeEntry.create({
        data: {
          projectId, invoiceId: inv.id, reference: ref, type: lines.every((l) => l[2]) ? "VARIATION" : "PROGRESS_CLAIM",
          description: lines.length === 1 ? lines[0][0] : `${lines[0][0]} + ${lines.length - 1} more`,
          amountCents: lines.reduce((a, l) => a + $(l[1]), 0), dateRaised: issue, datePaid: paid,
          variationId: lines.length === 1 ? lines[0][2] : undefined,
        },
      });
    }
  }

  // Bills: due 14 days after the invoice date; most are paid a couple of days before that
  const UNPAID = new Set(["Plastering: 50% progress", "Re-sand and patch living room (VAR-004)", "Waterproofing membrane and tile adhesive", "Smith Rough-in"]);
  const billDates = (date: Date, key: string, status = "SPENT") =>
    status !== "SPENT" ? {} : { dueDate: addDays(date, 14), paidDate: UNPAID.has(key) ? null : addDays(date, 12) };

  // Which trade normally does each budget line
  const lineTrade: Record<string, string | undefined> = {
    DEMOLITION: t.demo, CARPENTRY: t.carp, ELECTRICAL: t.elec, PLUMBING: t.plumb, PLASTERING: t.plaster,
    JOINERY: t.join, PAINTING: t.paint, FLOORING: t.floor, MATERIALS: t.supplies, EQUIPMENT_HIRE: t.hire,
  };

  async function createBudget(projectId: string, amounts: Record<string, number>) {
    const ids: Record<string, string> = {};
    for (const [i, cat] of BUDGET_CATEGORIES.entries()) {
      const line = await db.budgetLine.create({
        data: { projectId, category: cat.code, budgetCents: $(amounts[cat.code] ?? 0), tradeId: lineTrade[cat.code], sortOrder: i },
      });
      ids[cat.code] = line.id;
    }
    const total = Object.values(amounts).reduce((a, b) => a + b, 0);
    return { ids, total };
  }

  // ============================================================ 1. Henderson: COMPLETE
  const henderson = await db.project.create({
    data: {
      name: "Henderson Kitchen & Bathroom",
      clientName: "Mark & Lisa Henderson",
      clientPhone: "0491 571 491",
      clientEmail: "hendersons@email.example",
      siteAddress: "14 Banksia Avenue, Cronulla NSW 2230",
      status: "COMPLETE",
      startDate: d(2026, 3, 3),
      targetFinishDate: d(2026, 5, 29),
      contractValueCents: $(86_500),
      colour: PROJECT_COLOURS[0],
      projectManagerId: pm,
      notes: "Full kitchen and main bathroom renovation. Handed over on time.",
    },
  });
  const hb = await createBudget(henderson.id, {
    DEMOLITION: 4_000, CARPENTRY: 9_500, ELECTRICAL: 7_500, PLUMBING: 12_000, PLASTERING: 5_500, JOINERY: 16_000,
    PAINTING: 3_800, FLOORING: 6_200, MATERIALS: 7_000, EQUIPMENT_HIRE: 900, CONTINGENCY: 4_325, PROFIT_MARGIN: 9_775,
  });
  if (hb.total !== 86_500) throw new Error(`Henderson budget adds to ${hb.total}`);

  const hStages: [string, Date, Date, string | undefined][] = [
    ["Demolition & strip-out", d(2026, 3, 3), d(2026, 3, 6), t.demo],
    ["Plumbing rough-in", d(2026, 3, 9), d(2026, 3, 13), t.plumb],
    ["Electrical rough-in", d(2026, 3, 11), d(2026, 3, 13), t.elec],
    ["Plastering", d(2026, 3, 16), d(2026, 3, 27), t.plaster],
    ["Joinery install", d(2026, 4, 13), d(2026, 4, 24), t.join],
    ["Tiling & flooring", d(2026, 4, 27), d(2026, 5, 8), t.floor],
    ["Painting", d(2026, 5, 11), d(2026, 5, 20), t.paint],
    ["Plumbing & electrical fit-off", d(2026, 5, 21), d(2026, 5, 27), t.plumb],
    ["Handover", d(2026, 5, 29), d(2026, 5, 29), undefined],
  ];
  for (const [i, [name, startDate, endDate, tradeId]] of hStages.entries()) {
    await db.stage.create({ data: { projectId: henderson.id, name, startDate, endDate, tradeId, completedAt: endDate, sortOrder: i } });
  }

  const hVar = await db.variation.create({
    data: {
      projectId: henderson.id, number: 1, title: "Extra power points in kitchen",
      description: "Client asked for four extra double power points along the new kitchen benchtop and one in the pantry.",
      budgetLineId: hb.ids.ELECTRICAL, tradeId: t.elec, reason: "CLIENT_REQUEST",
      costCents: $(1_200), markupBps: 1500, priceCents: applyMarkup($(1_200), 1500), whoPays: "CLIENT",
      extraDays: 0, status: "PAID", raisedById: pm,
      raisedAt: d(2026, 3, 10), sentAt: d(2026, 3, 10), decidedAt: d(2026, 3, 11), invoicedAt: d(2026, 5, 29), paidAt: d(2026, 6, 10),
    },
  });

  const hCosts: [string, string, string | undefined, string, number, Date, string?, string?][] = [
    // line, type, trade, description, dollars, date, invoice no, variation
    ["DEMOLITION", "TRADE_INVOICE", t.demo, "Strip-out and demolition", 3_850, d(2026, 3, 6), "SD-0981"],
    ["PLUMBING", "TRADE_INVOICE", t.plumb, "Rough-in", 5_600, d(2026, 3, 13), "ABC-2210"],
    ["ELECTRICAL", "TRADE_INVOICE", t.elec, "Rough-in", 3_900, d(2026, 3, 13), "BL-7781"],
    ["ELECTRICAL", "TRADE_INVOICE", t.elec, "Extra power points (VAR-001)", 1_200, d(2026, 3, 20), "BL-7790", "var"],
    ["MATERIALS", "MATERIALS", t.supplies, "Framing timber, plasterboard, fixings", 2_140, d(2026, 3, 9), "INV-55120"],
    ["PLASTERING", "TRADE_INVOICE", t.plaster, "Plaster walls and ceilings", 5_410, d(2026, 3, 27), "SW-334"],
    ["EQUIPMENT_HIRE", "HIRE", t.hire, "Skip bins x 2", 860, d(2026, 3, 31), "MEH-1290"],
    ["CARPENTRY", "TRADE_INVOICE", t.carp, "Framing, bulkheads and fix-out", 9_100, d(2026, 4, 10), "HC-118"],
    ["MATERIALS", "MATERIALS", t.supplies, "Waterproofing, adhesives, trims", 2_895, d(2026, 4, 14), "INV-55871"],
    ["JOINERY", "TRADE_INVOICE", t.join, "Kitchen cabinetry and vanity", 15_950, d(2026, 4, 24), "OJ-2045"],
    ["FLOORING", "TRADE_INVOICE", t.floor, "Tiling: bathroom floor/walls and kitchen splashback", 6_180, d(2026, 5, 8), "FT-612"],
    ["MATERIALS", "MATERIALS", t.supplies, "Tiles and grout", 2_280, d(2026, 4, 22), "INV-56002"],
    ["PAINTING", "TRADE_INVOICE", t.paint, "Paint kitchen, bathroom and hallway", 3_720, d(2026, 5, 20), "CP-0457"],
    ["PLUMBING", "TRADE_INVOICE", t.plumb, "Fit-off", 6_880, d(2026, 5, 27), "ABC-2390"],
    ["ELECTRICAL", "TRADE_INVOICE", t.elec, "Fit-off", 3_450, d(2026, 5, 27), "BL-8010"],
  ];
  for (const [cat, type, tradeId, description, dollars, date, invoiceNumber, v] of hCosts) {
    await db.costEntry.create({
      data: { projectId: henderson.id, budgetLineId: hb.ids[cat], tradeId, type, status: "SPENT", description, amountCents: $(dollars), date, invoiceNumber, variationId: v ? hVar.id : undefined, ...billDates(date, "henderson") },
    });
  }
  await invoice(henderson.id, d(2026, 2, 20), [["Claim 1: deposit (10%)", 8_650]], d(2026, 2, 24));
  await invoice(henderson.id, d(2026, 3, 30), [["Claim 2: rough-in and plaster complete (30%)", 25_950]], d(2026, 4, 7));
  await invoice(henderson.id, d(2026, 5, 8), [["Claim 3: joinery and tiling complete (30%)", 25_950]], d(2026, 5, 15));
  await invoice(henderson.id, d(2026, 5, 29), [["Claim 4: practical completion (30%)", 25_950], ["VAR-001: Extra power points in kitchen", 1_380, hVar.id]], d(2026, 6, 10));

  // ============================================================ 2. Smith St: IN PROGRESS
  const smith = await db.project.create({
    data: {
      name: "Smith St Renovation",
      clientName: "Jo Smith",
      clientPhone: "0491 571 804",
      clientEmail: "jo.smith@email.example",
      siteAddress: "27 Smith Street, Marrickville NSW 2204",
      status: "IN_PROGRESS",
      startDate: d(2026, 9, 8),
      targetFinishDate: d(2027, 2, 19),
      contractValueCents: $(248_000),
      colour: PROJECT_COLOURS[1],
      projectManagerId: pm,
      notes: "Whole-of-house renovation of a 1920s semi: new kitchen, bathroom and laundry, re-plaster and new floors throughout. Site closed 21 Dec to 8 Jan.",
    },
  });
  const sb = await createBudget(smith.id, {
    DEMOLITION: 9_500, CARPENTRY: 42_000, ELECTRICAL: 18_500, PLUMBING: 24_000, PLASTERING: 16_500, JOINERY: 28_000,
    PAINTING: 11_000, FLOORING: 14_500, MATERIALS: 31_000, EQUIPMENT_HIRE: 4_200, CONTINGENCY: 24_800, PROFIT_MARGIN: 24_000,
  });
  if (sb.total !== 248_000) throw new Error(`Smith St budget adds to ${sb.total}`);

  const sStages: [string, Date, Date, string | undefined, Date | null][] = [
    ["Demolition & asbestos removal", d(2026, 9, 8), d(2026, 9, 19), t.demo, d(2026, 9, 19)],
    ["Subfloor & framing", d(2026, 9, 22), d(2026, 10, 24), t.carp, d(2026, 10, 24)],
    ["Plumbing rough-in", d(2026, 10, 20), d(2026, 10, 31), t.plumb, d(2026, 10, 31)],
    ["Electrical rough-in", d(2026, 10, 27), d(2026, 11, 7), t.elec, d(2026, 11, 7)],
    // Not finished → 3 days overdue on 1 Dec 2026
    ["Plastering", d(2026, 11, 10), d(2026, 11, 28), t.plaster, null],
    ["Bathroom waterproofing", d(2026, 12, 3), d(2026, 12, 5), t.plumb, null],
    ["Joinery install", d(2026, 12, 7), d(2026, 12, 18), t.join, null],
    ["Painting", d(2027, 1, 11), d(2027, 1, 22), t.paint, null],
    ["Electrical fit-off", d(2027, 1, 25), d(2027, 1, 29), t.elec, null],
    ["Plumbing fit-off", d(2027, 1, 25), d(2027, 1, 29), t.plumb, null],
    ["Flooring", d(2027, 2, 1), d(2027, 2, 10), t.floor, null],
    ["Final clean & handover", d(2027, 2, 19), d(2027, 2, 19), undefined, null],
  ];
  const ss: Record<string, string> = {};
  for (const [i, [name, startDate, endDate, tradeId, completedAt]] of sStages.entries()) {
    const s = await db.stage.create({ data: { projectId: smith.id, name, startDate, endDate, tradeId, completedAt, sortOrder: i } });
    ss[name] = s.id;
  }

  const sVar = async (data: {
    number: number; title: string; description: string; line: string; trade: string; reason: string;
    cost: number; whoPays: string; extraDays: number; stage?: string; scheduleApplied?: boolean; status: string;
    raisedById: string; raisedAt: Date; sentAt?: Date; decidedAt?: Date; invoicedAt?: Date; paidAt?: Date;
  }) => {
    const markupBps = data.whoPays === "CLIENT" ? 1500 : 0;
    const costCents = $(data.cost);
    return db.variation.create({
      data: {
        projectId: smith.id, number: data.number, title: data.title, description: data.description,
        budgetLineId: sb.ids[data.line], tradeId: data.trade, reason: data.reason, costCents, markupBps,
        priceCents: data.whoPays === "CLIENT" ? applyMarkup(costCents, markupBps) : 0,
        whoPays: data.whoPays, extraDays: data.extraDays, stageId: data.stage ? ss[data.stage] : undefined,
        scheduleApplied: data.scheduleApplied ?? false, status: data.status, raisedById: data.raisedById,
        raisedAt: data.raisedAt, sentAt: data.sentAt, decidedAt: data.decidedAt, invoicedAt: data.invoicedAt, paidAt: data.paidAt,
      },
    });
  };

  const var2 = await sVar({
    number: 1, title: "Asbestos found behind bathroom wall sheeting",
    description: "During strip-out the demolition crew found bonded asbestos sheeting behind the bathroom wall tiles. Work stopped and a licensed removalist was called in to remove and dispose of it, with a clearance certificate.",
    line: "DEMOLITION", trade: t.asbestos, reason: "UNFORESEEN", cost: 4_200, whoPays: "CLIENT", extraDays: 3,
    stage: "Demolition & asbestos removal", scheduleApplied: true, status: "PAID", raisedById: pm,
    raisedAt: d(2026, 9, 12), sentAt: d(2026, 9, 12), decidedAt: d(2026, 9, 15), invoicedAt: d(2026, 9, 22), paidAt: d(2026, 9, 29),
  });
  const var1 = await sVar({
    number: 2, title: "Rotten subfloor under kitchen",
    description: "Once the old kitchen floor was lifted, about 18 m² of bearers and joists were found rotten from a long-term leak. They need replacing before the new floor can go down.",
    line: "CARPENTRY", trade: t.carp, reason: "UNFORESEEN", cost: 6_850, whoPays: "CLIENT", extraDays: 4,
    stage: "Subfloor & framing", scheduleApplied: true, status: "INVOICED", raisedById: pm,
    raisedAt: d(2026, 9, 24), sentAt: d(2026, 9, 25), decidedAt: d(2026, 9, 26), invoicedAt: d(2026, 11, 20),
  });
  await sVar({
    number: 3, title: "Add skylight to hallway",
    description: "Client would like a 600 × 900 mm skylight added in the hallway to bring in more natural light. Includes framing the ceiling opening, roof flashing and making good.",
    line: "CARPENTRY", trade: t.carp, reason: "CLIENT_REQUEST", cost: 3_400, whoPays: "CLIENT", extraDays: 2,
    stage: "Painting", status: "SENT", raisedById: pm, raisedAt: d(2026, 11, 24), sentAt: d(2026, 11, 25),
  });
  const var4 = await sVar({
    number: 4, title: "Re-sand and patch plaster joints in living room",
    description: "Plaster joints in the living room are visible under the new downlights and need re-sanding and a skim coat. Our error in setting out the lights, so we're covering the cost.",
    line: "PLASTERING", trade: t.plaster, reason: "REWORK", cost: 1_150, whoPays: "CONTINGENCY", extraDays: 1,
    stage: "Plastering", scheduleApplied: true, status: "APPROVED", raisedById: owner,
    raisedAt: d(2026, 11, 27), decidedAt: d(2026, 11, 27),
  });
  await sVar({
    number: 5, title: "Interconnected smoke alarms required by certifier",
    description: "The certifier requires the existing smoke alarms to be replaced with hard-wired interconnected alarms in all bedrooms and the hallway to meet current standards.",
    line: "ELECTRICAL", trade: t.elec, reason: "COUNCIL", cost: 980, whoPays: "CLIENT", extraDays: 0,
    status: "DRAFT", raisedById: pm, raisedAt: d(2026, 11, 30),
  });

  const sCosts: [string, string, string | undefined, string, number, Date, string, string | null, string?][] = [
    // line, type, trade, description, dollars, date, status, invoice no, variation key
    ["DEMOLITION", "TRADE_INVOICE", t.demo, "Strip-out and demolition", 8_800, d(2026, 9, 19), "SPENT", "SD-1042"],
    ["DEMOLITION", "TRADE_INVOICE", t.asbestos, "Asbestos removal and clearance (VAR-001)", 4_200, d(2026, 9, 18), "SPENT", "SA-0311", "v2"],
    ["EQUIPMENT_HIRE", "HIRE", t.hire, "Skip bins x 3 and temporary fencing", 1_850, d(2026, 9, 30), "SPENT", "MEH-1544"],
    ["MATERIALS", "MATERIALS", t.supplies, "Bearers, joists, framing timber", 6_320, d(2026, 9, 26), "SPENT", "INV-61207"],
    ["CARPENTRY", "TRADE_INVOICE", t.carp, "Subfloor replacement (VAR-002)", 6_850, d(2026, 10, 10), "SPENT", "HC-162", "v1"],
    ["CARPENTRY", "TRADE_INVOICE", t.carp, "Subfloor and wall framing", 24_500, d(2026, 10, 24), "SPENT", "HC-171"],
    ["CARPENTRY", "TRADE_INVOICE", t.carp, "Fix-out carpentry (quote accepted)", 11_000, d(2026, 10, 24), "COMMITTED", null],
    ["MATERIALS", "MATERIALS", t.supplies, "Plumbing and electrical rough-in materials", 8_450, d(2026, 10, 18), "SPENT", "INV-61950"],
    ["PLUMBING", "TRADE_INVOICE", t.plumb, "Rough-in: kitchen, bathroom, laundry", 9_800, d(2026, 10, 31), "SPENT", "ABC-3012"],
    ["PLUMBING", "TRADE_INVOICE", t.plumb, "Waterproofing and fit-off (quote accepted)", 8_200, d(2026, 10, 31), "COMMITTED", null],
    ["JOINERY", "TRADE_INVOICE", t.join, "Kitchen, laundry and robes: 50% deposit", 10_900, d(2026, 10, 30), "SPENT", "OJ-2311"],
    ["JOINERY", "TRADE_INVOICE", t.join, "Kitchen, laundry and robes: balance (quote accepted)", 10_900, d(2026, 10, 30), "COMMITTED", null],
    ["ELECTRICAL", "TRADE_INVOICE", t.elec, "Rough-in", 12_000, d(2026, 11, 7), "SPENT", "BL-8822"],
    ["ELECTRICAL", "TRADE_INVOICE", t.elec, "Fit-off (quote accepted)", 5_575, d(2026, 11, 7), "COMMITTED", null],
    ["MATERIALS", "MATERIALS", t.supplies, "Plasterboard, cornice and compounds", 5_980, d(2026, 11, 6), "SPENT", "INV-62488"],
    ["PLASTERING", "TRADE_INVOICE", t.plaster, "Plastering: 50% progress", 8_250, d(2026, 11, 20), "SPENT", "SW-402"],
    ["PLASTERING", "TRADE_INVOICE", t.plaster, "Plastering: balance (quote accepted)", 8_250, d(2026, 11, 10), "COMMITTED", null],
    ["PLASTERING", "TRADE_INVOICE", t.plaster, "Re-sand and patch living room (VAR-004)", 1_150, d(2026, 11, 28), "SPENT", "SW-409", "v4"],
    ["PAINTING", "TRADE_INVOICE", t.paint, "Paint whole house (quote accepted)", 8_500, d(2026, 11, 12), "COMMITTED", null],
    ["FLOORING", "TRADE_INVOICE", t.floor, "Engineered oak floors and tiling (quote accepted)", 11_200, d(2026, 11, 12), "COMMITTED", null],
    ["MATERIALS", "MATERIALS", t.supplies, "Waterproofing membrane and tile adhesive", 1_640, d(2026, 12, 1), "SPENT", "INV-63015"],
    ["MATERIALS", "MATERIALS", t.supplies, "Tiles and tapware (ordered)", 4_000, d(2026, 11, 26), "COMMITTED", null],
  ];
  const varIds: Record<string, string> = { v1: var1.id, v2: var2.id, v4: var4.id };
  for (const [cat, type, tradeId, description, dollars, date, status, invoiceNumber, v] of sCosts) {
    await db.costEntry.create({
      data: {
        projectId: smith.id, budgetLineId: sb.ids[cat], tradeId, type, status, description, amountCents: $(dollars), date, invoiceNumber, variationId: v ? varIds[v] : undefined,
        ...billDates(date, cat === "ELECTRICAL" && description === "Rough-in" ? "Smith Rough-in" : description, status),
      },
    });
  }
  await invoice(smith.id, d(2026, 9, 1), [["Claim 1: deposit (10%)", 24_800]], d(2026, 9, 5));
  await invoice(smith.id, d(2026, 9, 22), [["VAR-001: Asbestos found behind bathroom wall sheeting", 4_830, var2.id]], d(2026, 9, 29));
  await invoice(smith.id, d(2026, 10, 3), [["Claim 2: demolition and subfloor complete (15%)", 37_200]], d(2026, 10, 13));
  await invoice(smith.id, d(2026, 11, 20), [["VAR-002: Rotten subfloor under kitchen", 7_877.5, var1.id]], null);

  // ============================================================ 3. Nguyen Granny Flat: WON (upcoming)
  const nguyen = await db.project.create({
    data: {
      name: "Nguyen Granny Flat",
      clientName: "Thanh & Linh Nguyen",
      clientPhone: "0491 572 549",
      clientEmail: "nguyen.family@email.example",
      siteAddress: "9 Coolabah Crescent, Penrith NSW 2750",
      status: "WON",
      startDate: d(2027, 1, 11),
      targetFinishDate: d(2027, 6, 25),
      contractValueCents: $(165_000),
      colour: PROJECT_COLOURS[2],
      projectManagerId: owner,
      notes: "New 2-bedroom granny flat in the back yard. Approved via CDC. Contract signed 18 Nov.",
    },
  });
  const nb = await createBudget(nguyen.id, {
    DEMOLITION: 3_500, CARPENTRY: 32_000, ELECTRICAL: 13_500, PLUMBING: 19_000, PLASTERING: 9_000, JOINERY: 12_500,
    PAINTING: 7_500, FLOORING: 9_000, MATERIALS: 23_000, EQUIPMENT_HIRE: 4_500, CONTINGENCY: 16_500, PROFIT_MARGIN: 15_000,
  });
  if (nb.total !== 165_000) throw new Error(`Nguyen budget adds to ${nb.total}`);

  const nStages: [string, Date, Date, string | undefined][] = [
    ["Site set-out & clearing", d(2027, 1, 11), d(2027, 1, 15), t.demo],
    ["Slab & footings", d(2027, 1, 18), d(2027, 1, 29), t.carp],
    ["Framing & roof", d(2027, 2, 1), d(2027, 2, 19), t.carp],
    ["Plumbing rough-in", d(2027, 2, 22), d(2027, 2, 26), t.plumb],
    ["Electrical rough-in", d(2027, 2, 24), d(2027, 3, 3), t.elec],
    ["Plastering", d(2027, 3, 9), d(2027, 3, 20), t.plaster],
    ["Joinery install", d(2027, 3, 30), d(2027, 4, 9), t.join],
    ["Painting", d(2027, 4, 12), d(2027, 4, 23), t.paint],
    ["Flooring", d(2027, 4, 26), d(2027, 5, 7), t.floor],
    ["Plumbing & electrical fit-off", d(2027, 5, 10), d(2027, 5, 21), t.plumb],
    ["Handover", d(2027, 6, 25), d(2027, 6, 25), undefined],
  ];
  for (const [i, [name, startDate, endDate, tradeId]] of nStages.entries()) {
    await db.stage.create({ data: { projectId: nguyen.id, name, startDate, endDate, tradeId, sortOrder: i } });
  }
  await db.costEntry.create({
    data: { projectId: nguyen.id, budgetLineId: nb.ids.MATERIALS, tradeId: t.supplies, type: "MATERIALS", status: "COMMITTED", description: "Frame and truss order (quote accepted)", amountCents: $(14_500), date: d(2026, 11, 24) },
  });
  await invoice(nguyen.id, d(2026, 11, 20), [["Claim 1: deposit (10%)", 16_500]], d(2026, 11, 25));
  await invoice(smith.id, d(2026, 11, 24), [["Claim 3: frame and rough-in complete (20%)", 49_600]], d(2026, 12, 1));
  await invoice(smith.id, d(2026, 12, 2), [["Claim 4: plaster complete (15%)", 37_200]], null, true);

  // ------------------------------------------------------------ budget templates
  const templates: [string, string, Record<string, number>][] = [
    ["Kitchen & Bathroom Reno", "Typical split for a kitchen and/or bathroom renovation.", {
      DEMOLITION: 500, CARPENTRY: 1100, ELECTRICAL: 850, PLUMBING: 1250, PLASTERING: 650, JOINERY: 1600,
      PAINTING: 450, FLOORING: 700, MATERIALS: 800, EQUIPMENT_HIRE: 100, CONTINGENCY: 1000, PROFIT_MARGIN: 1000 }],
    ["Full House Renovation", "Whole-of-house renovation of an existing home.", {
      DEMOLITION: 400, CARPENTRY: 1700, ELECTRICAL: 750, PLUMBING: 950, PLASTERING: 650, JOINERY: 1100,
      PAINTING: 450, FLOORING: 600, MATERIALS: 1250, EQUIPMENT_HIRE: 150, CONTINGENCY: 1000, PROFIT_MARGIN: 1000 }],
    ["Granny Flat (new build)", "New detached granny flat or studio.", {
      DEMOLITION: 200, CARPENTRY: 1950, ELECTRICAL: 800, PLUMBING: 1150, PLASTERING: 550, JOINERY: 750,
      PAINTING: 450, FLOORING: 550, MATERIALS: 1400, EQUIPMENT_HIRE: 250, CONTINGENCY: 1000, PROFIT_MARGIN: 950 }],
  ];
  for (const [name, description, shares] of templates) {
    const total = Object.values(shares).reduce((a, b) => a + b, 0);
    if (total !== 10000) throw new Error(`Template ${name} adds to ${total / 100}%`);
    await db.budgetTemplate.create({
      data: { name, description, lines: { create: Object.entries(shares).map(([category, percentBps]) => ({ category, percentBps })) } },
    });
  }

  console.log(`✓ Sample data loaded: 3 users, 11 trades, 3 projects, 6 extra costs, ${invoiceNo} invoices, 3 budget templates.`);
  console.log(`  Sign in with owner@casava.com.au / pm@casava.com.au / admin@casava.com.au, password: ${SAMPLE_PASSWORD}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
