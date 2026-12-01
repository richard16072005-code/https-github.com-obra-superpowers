import { getCurrentUser } from "@/lib/auth";
import { getProject } from "@/lib/data";
import { loadCompanyPnl, readPeriod } from "@/lib/pnl-data";
import { toCsv, toXlsx, type Sheet } from "@/lib/export";
import { categoryLabel, costTypeLabel, incomeTypeLabel, projectStatusLabel } from "@/lib/constants";
import { formatDate } from "@/lib/dates";
import { formatPercent } from "@/lib/money";

export const dynamic = "force-dynamic";

const fileSafe = (s: string) => s.replace(/[^\w .&-]/g, "").trim();

export async function GET(req: Request) {
  if (!(await getCurrentUser())) return new Response("Please sign in", { status: 401 });
  const q = new URL(req.url).searchParams;
  const format = q.get("format") === "csv" ? "csv" : "xlsx";
  let sheets: Sheet[];
  let name: string;

  if (q.get("scope") === "project") {
    const p = await getProject(q.get("id") ?? "");
    if (!p) return new Response("Not found", { status: 404 });
    const f = p.finance;
    const lineCat = Object.fromEntries(p.budgetLines.map((l) => [l.id, l.category]));
    name = `${p.name} Profit and Loss`;
    sheets = [
      {
        name: "Summary",
        columns: [{ header: "Item", key: "item", width: 36 }, { header: "Amount (ex GST)", key: "amount", money: true, width: 20 }],
        rows: [
          { item: "Contract value", amount: f.contractCents },
          { item: "Approved extra costs (charged to client)", amount: f.approvedVariationRevenueCents },
          { item: "Money In: invoiced", amount: f.invoicedCents },
          { item: "Money In: received", amount: f.receivedCents },
          { item: "Money Out: spent", amount: f.spentCents },
          { item: "Money Out: committed, not invoiced", amount: f.committedCents },
          { item: "Profit so far", amount: f.grossProfitCents },
          { item: `Margin so far: ${formatPercent(f.grossMarginBps)}`, amount: null },
          { item: "Forecast final profit", amount: f.forecastProfitCents },
          { item: `Forecast margin: ${formatPercent(f.forecastMarginBps)}`, amount: null },
        ],
      },
      {
        name: "Money In",
        columns: [
          { header: "Date raised", key: "raised", width: 14 }, { header: "Reference", key: "ref", width: 14 }, { header: "Type", key: "type" },
          { header: "Description", key: "desc", width: 40 }, { header: "Amount (ex GST)", key: "amount", money: true }, { header: "Date paid", key: "paid", width: 14 },
        ],
        rows: p.income.map((i) => ({ raised: formatDate(i.dateRaised), ref: i.reference, type: incomeTypeLabel(i.type), desc: i.description, amount: i.amountCents, paid: formatDate(i.datePaid) || "Not paid" })),
      },
      {
        name: "Money Out",
        columns: [
          { header: "Date", key: "date", width: 14 }, { header: "Budget line", key: "line" }, { header: "Type", key: "type" }, { header: "Description", key: "desc", width: 40 },
          { header: "Invoice no.", key: "inv", width: 14 }, { header: "Status", key: "status", width: 12 }, { header: "Amount (ex GST)", key: "amount", money: true },
        ],
        rows: p.costs.map((c) => ({
          date: formatDate(c.date), line: c.budgetLineId ? categoryLabel(lineCat[c.budgetLineId]) : "", type: costTypeLabel(c.type), desc: c.description,
          inv: c.invoiceNumber, status: c.status === "COMMITTED" ? "Committed" : "Spent", amount: c.amountCents,
        })),
      },
      {
        name: "Budget",
        columns: [
          { header: "Line", key: "line" }, { header: "Budgeted", key: "budget", money: true }, { header: "Extra costs", key: "extra", money: true },
          { header: "Committed", key: "committed", money: true }, { header: "Spent", key: "spent", money: true }, { header: "Left", key: "left", money: true },
        ],
        rows: f.lines.map((l) => ({ line: categoryLabel(l.category), budget: l.budgetCents, extra: l.variationCents, committed: l.committedCents, spent: l.spentCents, left: l.remainingCents })),
      },
    ];
    if (format === "csv") {
      // One flat CSV of every money movement
      sheets = [{
        name: "Transactions",
        columns: [
          { header: "Direction", key: "dir", width: 10 }, { header: "Date", key: "date" }, { header: "Description", key: "desc" },
          { header: "Category", key: "cat" }, { header: "Status", key: "status" }, { header: "Amount ex GST", key: "amount", money: true },
        ],
        rows: [
          ...p.income.map((i) => ({ dir: "Money In", date: formatDate(i.dateRaised), desc: [i.reference, i.description].filter(Boolean).join(": "), cat: incomeTypeLabel(i.type), status: i.datePaid ? `Paid ${formatDate(i.datePaid)}` : "Not paid", amount: i.amountCents })),
          ...p.costs.map((c) => ({ dir: "Money Out", date: formatDate(c.date), desc: c.description, cat: c.budgetLineId ? categoryLabel(lineCat[c.budgetLineId]) : costTypeLabel(c.type), status: c.status === "COMMITTED" ? "Committed" : "Spent", amount: c.amountCents })),
        ],
      }];
    }
  } else {
    const { kind, at } = readPeriod({ period: q.get("period") ?? undefined, at: q.get("at") ?? undefined });
    const { period, total, rows, months } = await loadCompanyPnl(kind, at);
    name = `Casava Profit and Loss ${period.label}`;
    const projectSheet: Sheet = {
      name: "By project",
      columns: [
        { header: "Project", key: "name", width: 32 }, { header: "Status", key: "status", width: 14 }, { header: "Money In (invoiced)", key: "inv", money: true, width: 20 },
        { header: "Money In (received)", key: "rec", money: true, width: 20 }, { header: "Money Out (spent)", key: "out", money: true, width: 20 },
        { header: "Profit", key: "profit", money: true }, { header: "Margin", key: "margin", width: 10 }, { header: "Forecast final profit", key: "forecast", money: true, width: 22 },
      ],
      rows: [
        ...rows.map((r) => ({ name: r.name, status: projectStatusLabel(r.status), inv: r.invoicedCents, rec: r.receivedCents, out: r.spentCents, profit: r.profitCents, margin: formatPercent(r.marginBps), forecast: r.forecastProfitCents })),
        { name: "TOTAL", status: "", inv: total.invoicedCents, rec: total.receivedCents, out: total.spentCents, profit: total.profitCents, margin: formatPercent(total.marginBps), forecast: null },
      ],
    };
    sheets = format === "csv" ? [projectSheet] : [
      projectSheet,
      {
        name: "By month",
        columns: [{ header: "Month", key: "m", width: 18 }, { header: "Money In (invoiced)", key: "inv", money: true, width: 20 }, { header: "Money Out (spent)", key: "out", money: true, width: 20 }, { header: "Profit", key: "profit", money: true }],
        rows: months.map((m) => ({ m: m.label, inv: m.invoicedCents, out: m.spentCents, profit: m.profitCents })),
      },
    ];
  }

  const file = fileSafe(name);
  if (format === "csv") {
    return new Response(toCsv(sheets[0]), {
      headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${file}.csv"` },
    });
  }
  const buf = await toXlsx(sheets, name);
  return new Response(buf, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${file}.xlsx"`,
    },
  });
}
