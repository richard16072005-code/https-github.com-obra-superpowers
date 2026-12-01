import { renderToBuffer } from "@react-pdf/renderer";
import { getCurrentUser } from "@/lib/auth";
import { getProject, getSettings } from "@/lib/data";
import { loadCompanyPnl, readPeriod } from "@/lib/pnl-data";
import { loadLogo } from "@/lib/pdf/common";
import { PnlReport, type ReportTable } from "@/lib/pdf/pnl-report";
import { categoryLabel, incomeTypeLabel, projectStatusLabel } from "@/lib/constants";
import { formatDate, formatDateTime } from "@/lib/dates";
import { formatMoney, formatPercent } from "@/lib/money";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  if (!(await getCurrentUser())) return new Response("Please sign in", { status: 401 });
  const q = new URL(req.url).searchParams;
  const settings = await getSettings();
  const logo = await loadLogo(settings.logoPath);
  const made = `Made ${formatDateTime(new Date())}`;
  let doc: React.ReactElement;
  let fileName: string;

  if (q.get("scope") === "project") {
    const p = await getProject(q.get("id") ?? "");
    if (!p) return new Response("Not found", { status: 404 });
    const f = p.finance;
    const lineCat = Object.fromEntries(p.budgetLines.map((l) => [l.id, l.category]));
    const tables: ReportTable[] = [
      {
        title: "Budget vs actual",
        columns: [{ header: "Line", width: 28 }, { header: "Budgeted", width: 18, align: "right" }, { header: "Committed", width: 18, align: "right" }, { header: "Spent", width: 18, align: "right" }, { header: "Left", width: 18, align: "right" }],
        rows: f.lines.filter((l) => l.budgetCents || l.spentCents || l.committedCents).map((l) => ({
          cells: [categoryLabel(l.category), formatMoney(l.budgetCents), l.category === "PROFIT_MARGIN" ? "" : formatMoney(l.committedCents), l.category === "PROFIT_MARGIN" ? "" : formatMoney(l.spentCents), l.category === "PROFIT_MARGIN" ? "" : formatMoney(l.remainingCents)],
        })),
      },
      {
        title: "Money In",
        columns: [{ header: "Raised", width: 15 }, { header: "Description", width: 45 }, { header: "Paid", width: 18 }, { header: "Amount", width: 22, align: "right" }],
        rows: [...p.income].sort((a, b) => a.dateRaised.getTime() - b.dateRaised.getTime()).map((i) => ({
          cells: [formatDate(i.dateRaised), [i.reference, i.description].filter(Boolean).join(": ") || incomeTypeLabel(i.type), formatDate(i.datePaid) || "Not paid", formatMoney(i.amountCents)],
        })),
      },
      {
        title: "Money Out",
        columns: [{ header: "Date", width: 15 }, { header: "Description", width: 37 }, { header: "Line", width: 16 }, { header: "Status", width: 12 }, { header: "Amount", width: 20, align: "right" }],
        rows: [...p.costs].sort((a, b) => a.date.getTime() - b.date.getTime()).map((c) => ({
          cells: [formatDate(c.date), c.description, c.budgetLineId ? categoryLabel(lineCat[c.budgetLineId]) : "", c.status === "COMMITTED" ? "Committed" : "Spent", formatMoney(c.amountCents)],
        })),
      },
    ];
    doc = (
      <PnlReport
        company={settings}
        logo={logo}
        title={`Profit & Loss: ${p.name}`}
        subtitle={`${p.siteAddress} · Client: ${p.clientName} · ${projectStatusLabel(p.status)}`}
        stats={[
          { label: "Money In", value: formatMoney(f.invoicedCents), sub: `${formatMoney(f.receivedCents)} received` },
          { label: "Money Out", value: formatMoney(f.spentCents), sub: `+ ${formatMoney(f.committedCents)} committed` },
          { label: "Profit so far", value: formatMoney(f.grossProfitCents), sub: `${formatPercent(f.grossMarginBps)} margin` },
          { label: "Forecast final profit", value: formatMoney(f.forecastProfitCents), sub: `${formatPercent(f.forecastMarginBps)} margin` },
        ]}
        tables={tables}
        footer={`${p.name} · ${made}`}
      />
    );
    fileName = `Profit and Loss ${p.name}`;
  } else {
    const { kind, at } = readPeriod({ period: q.get("period") ?? undefined, at: q.get("at") ?? undefined });
    const { period, total, rows, months } = await loadCompanyPnl(kind, at);
    doc = (
      <PnlReport
        company={settings}
        logo={logo}
        title="Profit & Loss"
        subtitle={`${period.label} · all projects`}
        stats={[
          { label: "Money In (invoiced)", value: formatMoney(total.invoicedCents), sub: `${formatMoney(total.receivedCents)} received` },
          { label: "Money Out (spent)", value: formatMoney(total.spentCents) },
          { label: "Profit", value: formatMoney(total.profitCents) },
          { label: "Margin", value: formatPercent(total.marginBps) },
        ]}
        tables={[
          {
            title: "By project",
            columns: [{ header: "Project", width: 30 }, { header: "Money In", width: 17, align: "right" }, { header: "Money Out", width: 17, align: "right" }, { header: "Profit", width: 17, align: "right" }, { header: "Margin", width: 9, align: "right" }, { header: "Forecast", width: 10, align: "right" }],
            rows: [
              ...rows.map((r) => ({ cells: [r.name, formatMoney(r.invoicedCents), formatMoney(r.spentCents), formatMoney(r.profitCents), formatPercent(r.marginBps), formatPercent(r.forecastMarginBps, 0)] })),
              { cells: ["Total", formatMoney(total.invoicedCents), formatMoney(total.spentCents), formatMoney(total.profitCents), formatPercent(total.marginBps), ""], total: true },
            ],
          },
          {
            title: "By month",
            columns: [{ header: "Month", width: 31 }, { header: "Money In", width: 23, align: "right" }, { header: "Money Out", width: 23, align: "right" }, { header: "Profit", width: 23, align: "right" }],
            rows: months.map((m) => ({ cells: [m.label, formatMoney(m.invoicedCents), formatMoney(m.spentCents), formatMoney(m.profitCents)] })),
          },
        ]}
        footer={`Profit & Loss ${period.label} · ${made}`}
      />
    );
    fileName = `Profit and Loss ${period.label}`;
  }

  const pdf = await renderToBuffer(doc as Parameters<typeof renderToBuffer>[0]);
  return new Response(new Uint8Array(pdf), {
    headers: { "Content-Type": "application/pdf", "Content-Disposition": `inline; filename="${fileName.replace(/[^\w .&-]/g, "")}.pdf"`, "Cache-Control": "no-store" },
  });
}
