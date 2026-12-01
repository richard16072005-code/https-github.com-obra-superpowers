import "server-only";
import ExcelJS from "exceljs";

export type Sheet = { name: string; columns: { header: string; key: string; money?: boolean; width?: number }[]; rows: Record<string, string | number | null>[] };

/** Build an .xlsx with nicely formatted money columns (dollars, from cents). */
export async function toXlsx(sheets: Sheet[], title: string): Promise<ArrayBuffer> {
  const wb = new ExcelJS.Workbook();
  wb.creator = "Casava Construction Hub";
  wb.title = title;
  for (const s of sheets) {
    const ws = wb.addWorksheet(s.name.slice(0, 31));
    ws.columns = s.columns.map((c) => ({ header: c.header, key: c.key, width: c.width ?? (c.money ? 16 : 24) }));
    ws.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
    ws.getRow(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF111111" } };
    for (const r of s.rows) {
      const row: Record<string, string | number | null> = {};
      for (const c of s.columns) {
        const v = r[c.key];
        row[c.key] = c.money && typeof v === "number" ? v / 100 : v; // cents → dollars for Excel only
      }
      ws.addRow(row);
    }
    s.columns.forEach((c, i) => {
      if (c.money) ws.getColumn(i + 1).numFmt = '"$"#,##0.00;[Red]-"$"#,##0.00';
    });
    ws.views = [{ state: "frozen", ySplit: 1 }];
  }
  return (await wb.xlsx.writeBuffer()) as ArrayBuffer;
}

/** CSV for one sheet. Money as plain numbers with 2 decimals (no floats: built from cents). */
export function toCsv(s: Sheet): string {
  const esc = (v: unknown) => {
    const t = v === null || v === undefined ? "" : String(v);
    return /[",\n\r]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
  };
  const money = (c: number) => `${c < 0 ? "-" : ""}${Math.floor(Math.abs(c) / 100)}.${String(Math.abs(c) % 100).padStart(2, "0")}`;
  const lines = [s.columns.map((c) => esc(c.header)).join(",")];
  for (const r of s.rows) lines.push(s.columns.map((c) => (c.money && typeof r[c.key] === "number" ? money(r[c.key] as number) : esc(r[c.key]))).join(","));
  return "﻿" + lines.join("\r\n"); // BOM so Excel opens it as UTF-8
}
