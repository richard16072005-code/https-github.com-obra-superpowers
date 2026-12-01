import "server-only";
import { Document, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import { base, GREY, LIGHT, PdfFooter, PdfHeader, RED } from "./common";

const s = StyleSheet.create({
  stats: { flexDirection: "row", flexWrap: "wrap", marginHorizontal: -4, marginBottom: 6 },
  stat: { width: "25%", padding: 4 },
  statBox: { backgroundColor: LIGHT, borderRadius: 6, padding: 8, minHeight: 58 },
  statValue: { fontFamily: "Helvetica-Bold", fontSize: 13, marginTop: 2 },
  statSub: { fontSize: 8, color: GREY, marginTop: 2 },
  table: { marginTop: 4, marginBottom: 8 },
  tr: { flexDirection: "row", borderBottomWidth: 0.5, borderBottomColor: "#D1D5DB", paddingVertical: 4 },
  th: { flexDirection: "row", backgroundColor: "#111111", color: "#FFFFFF", paddingVertical: 5, fontFamily: "Helvetica-Bold", fontSize: 8 },
  total: { fontFamily: "Helvetica-Bold" },
  neg: { color: RED },
});

export type ReportTable = {
  title: string;
  columns: { header: string; width: number; align?: "right" }[];
  rows: { cells: string[]; total?: boolean }[];
};

export function PnlReport({
  company,
  logo,
  title,
  subtitle,
  stats,
  tables,
  footer,
}: {
  company: { companyName: string; abn: string | null; address: string | null; phone: string | null; email: string | null };
  logo: { data: Buffer; format: "png" | "jpg" } | null;
  title: string;
  subtitle: string;
  stats: { label: string; value: string; sub?: string }[];
  tables: ReportTable[];
  footer: string;
}) {
  return (
    <Document title={title} author={company.companyName}>
      <Page size="A4" style={base.page}>
        <PdfHeader logo={logo} company={company} />
        <Text style={base.h1}>{title}</Text>
        <Text style={{ color: GREY, marginBottom: 12 }}>{subtitle}</Text>
        <View style={s.stats}>
          {stats.map((st) => (
            <View key={st.label} style={s.stat}>
              <View style={s.statBox}>
                <Text style={base.label}>{st.label}</Text>
                <Text style={[s.statValue, st.value.startsWith("-") ? s.neg : {}]}>{st.value}</Text>
                {st.sub && <Text style={s.statSub}>{st.sub}</Text>}
              </View>
            </View>
          ))}
        </View>
        {tables.map((t) => (
          <View key={t.title} style={s.table}>
            <Text style={base.h2}>{t.title}</Text>
            {t.rows.length === 0 ? (
              <Text style={{ color: GREY }}>Nothing to show.</Text>
            ) : (
              <>
                <View style={s.th} fixed>
                  {t.columns.map((c) => (
                    <Text key={c.header} style={{ width: `${c.width}%`, paddingHorizontal: 4, textAlign: c.align ?? "left" }}>{c.header}</Text>
                  ))}
                </View>
                {t.rows.map((r, i) => (
                  <View key={i} style={s.tr} wrap={false}>
                    {r.cells.map((cell, j) => (
                      <Text key={j} style={[{ width: `${t.columns[j].width}%`, paddingHorizontal: 4, textAlign: t.columns[j].align ?? "left" }, r.total ? s.total : {}, cell.startsWith("-$") ? s.neg : {}]}>{cell}</Text>
                    ))}
                  </View>
                ))}
              </>
            )}
          </View>
        ))}
        <Text style={{ color: GREY, fontSize: 8, marginTop: 10 }}>All amounts exclude GST.</Text>
        <PdfFooter left={footer} />
      </Page>
    </Document>
  );
}
