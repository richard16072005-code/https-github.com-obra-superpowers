"use client";

import {
  Bar, BarChart, CartesianGrid, Cell, Legend, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { formatMoney, formatMoneyShort } from "@/lib/money";

// Validated (colourblind-safe) series colours: Money In, Money Out, Actual spend.
// Status colours (green/amber/red) are never used for series.
export const SERIES = { in: "#257de0", out: "#f47230", actual: "#00b894", budget: "#d1d5db" };

const axis = { fontSize: 13, fill: "#6B7280", fontFamily: "Montserrat, sans-serif" };

function MoneyTooltip({ active, payload, label }: { active?: boolean; payload?: { name: string; value: number; color: string }[]; label?: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-line bg-white px-4 py-3 text-sm shadow-soft">
      <p className="mb-1 font-bold text-ink">{label}</p>
      {payload.map((p) => (
        <p key={p.name} className="flex items-center gap-2 text-ink">
          <span className="h-2.5 w-2.5 rounded-full" style={{ background: p.color }} aria-hidden />
          {p.name}: <span className="font-semibold tabular-nums">{formatMoney(p.value)}</span>
        </p>
      ))}
    </div>
  );
}

export function MonthlyChart({ data }: { data: { label: string; invoicedCents: number; spentCents: number }[] }) {
  const rows = data.map((d) => ({ month: d.label.replace(/^(\w{3})\w* (\d{2})(\d{2})$/, "$1 $3"), "Money In": d.invoicedCents, "Money Out": d.spentCents }));
  return (
    <div className="h-80" role="img" aria-label="Money in and money out by month. Exact figures are in the table below.">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={rows} margin={{ top: 8, right: 8, bottom: 0, left: 8 }} barGap={2}>
          <CartesianGrid vertical={false} stroke="#EEF0F2" />
          <XAxis dataKey="month" tick={axis} tickLine={false} axisLine={{ stroke: "#D1D5DB" }} interval="preserveStartEnd" />
          <YAxis tick={axis} tickLine={false} axisLine={false} tickFormatter={(v: number) => formatMoneyShort(v)} width={64} />
          <Tooltip content={<MoneyTooltip />} cursor={{ fill: "rgba(17,17,17,0.04)" }} />
          <Legend wrapperStyle={{ fontSize: 14, fontFamily: "Montserrat, sans-serif", color: "#111" }} iconType="circle" formatter={(v: string) => <span style={{ color: "#111111" }}>{v}</span>} />
          <Bar dataKey="Money In" fill={SERIES.in} radius={[4, 4, 0, 0]} maxBarSize={28} />
          <Bar dataKey="Money Out" fill={SERIES.out} radius={[4, 4, 0, 0]} maxBarSize={28} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ProfitByProjectChart({ data }: { data: { name: string; profitCents: number }[] }) {
  const height = Math.max(160, data.length * 56 + 40);
  return (
    <div style={{ height }} role="img" aria-label="Profit by project for this period. Exact figures are in the table below.">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data.map((d) => ({ name: d.name, Profit: d.profitCents }))} layout="vertical" margin={{ top: 4, right: 16, bottom: 4, left: 8 }}>
          <CartesianGrid horizontal={false} stroke="#EEF0F2" />
          <XAxis type="number" tick={axis} tickLine={false} axisLine={false} tickFormatter={(v: number) => formatMoneyShort(v)} />
          <YAxis type="category" dataKey="name" tick={axis} tickLine={false} axisLine={false} width={150} />
          <ReferenceLine x={0} stroke="#111111" />
          <Tooltip content={<MoneyTooltip />} cursor={{ fill: "rgba(17,17,17,0.04)" }} />
          <Bar dataKey="Profit" radius={4} maxBarSize={28}>
            {data.map((d) => <Cell key={d.name} fill={SERIES.in} fillOpacity={d.profitCents < 0 ? 0.55 : 1} />)}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function BudgetVsActualChart({ data }: { data: { name: string; budgetCents: number; usedCents: number }[] }) {
  const height = Math.max(180, data.length * 72 + 60);
  return (
    <div style={{ height }} role="img" aria-label="Budget versus spent plus committed, by project. Exact figures are in the table below.">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data.map((d) => ({ name: d.name, Budget: d.budgetCents, "Spent + committed": d.usedCents }))} layout="vertical" margin={{ top: 4, right: 16, bottom: 4, left: 8 }} barGap={2}>
          <CartesianGrid horizontal={false} stroke="#EEF0F2" />
          <XAxis type="number" tick={axis} tickLine={false} axisLine={false} tickFormatter={(v: number) => formatMoneyShort(v)} />
          <YAxis type="category" dataKey="name" tick={axis} tickLine={false} axisLine={false} width={150} />
          <Tooltip content={<MoneyTooltip />} cursor={{ fill: "rgba(17,17,17,0.04)" }} />
          <Legend wrapperStyle={{ fontSize: 14, fontFamily: "Montserrat, sans-serif", color: "#111" }} iconType="circle" formatter={(v: string) => <span style={{ color: "#111111" }}>{v}</span>} />
          <Bar dataKey="Budget" fill={SERIES.budget} radius={4} maxBarSize={22} />
          <Bar dataKey="Spent + committed" fill={SERIES.actual} radius={4} maxBarSize={22} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
