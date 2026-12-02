import "server-only";
import { Document, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import { base, GREY, LIGHT, PdfFooter, PdfHeader, RED } from "./common";
import { formatDate } from "@/lib/dates";
import { formatMoney, formatPercent } from "@/lib/money";

const s = StyleSheet.create({
  titleRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 14 },
  title: { fontFamily: "Helvetica-Bold", fontSize: 24, lineHeight: 1.2, color: RED, marginBottom: 2 },
  meta: { flexDirection: "row", marginBottom: 2 },
  metaLabel: { width: 70, color: GREY },
  th: { flexDirection: "row", backgroundColor: "#111111", color: "#FFFFFF", fontFamily: "Helvetica-Bold", fontSize: 9, paddingVertical: 6, paddingHorizontal: 8, marginTop: 14 },
  tr: { flexDirection: "row", borderBottomWidth: 0.5, borderBottomColor: "#D1D5DB", paddingVertical: 7, paddingHorizontal: 8 },
  desc: { flex: 1, paddingRight: 10 },
  amt: { width: 110, textAlign: "right" },
  totals: { marginLeft: "auto", width: 230, marginTop: 10 },
  totalRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 3 },
  grand: { flexDirection: "row", justifyContent: "space-between", borderTopWidth: 1.5, borderTopColor: "#111111", paddingTop: 6, marginTop: 4 },
  pay: { marginTop: 22, borderWidth: 1, borderColor: "#D1D5DB", borderRadius: 6, padding: 12, backgroundColor: LIGHT },
});

export type TaxInvoiceData = {
  company: { companyName: string; abn: string | null; address: string | null; phone: string | null; email: string | null; bankAccountName: string | null; bankBsb: string | null; bankAccountNumber: string | null };
  logo: { data: Buffer; format: "png" | "jpg" } | null;
  number: string;
  issueDate: Date;
  dueDate: Date;
  client: { name: string; address: string; project: string };
  lines: { description: string; amountCents: number }[];
  subtotalCents: number;
  gstCents: number;
  totalCents: number;
  gstBps: number;
  notes: string | null;
  paid: Date | null;
};

export function TaxInvoice(d: TaxInvoiceData) {
  return (
    <Document title={`${d.number} ${d.client.name}`} author={d.company.companyName}>
      <Page size="A4" style={base.page}>
        <PdfHeader logo={d.logo} company={d.company} />
        <View style={s.titleRow}>
          <View>
            <Text style={s.title}>TAX INVOICE</Text>
            <Text style={{ fontFamily: "Helvetica-Bold", fontSize: 12, marginTop: 2 }}>{d.number}</Text>
            {d.paid && <Text style={{ color: "#16A34A", fontFamily: "Helvetica-Bold", marginTop: 4 }}>PAID {formatDate(d.paid).toUpperCase()}</Text>}
          </View>
          <View>
            <View style={s.meta}><Text style={s.metaLabel}>Date</Text><Text style={base.value}>{formatDate(d.issueDate)}</Text></View>
            <View style={s.meta}><Text style={s.metaLabel}>Due date</Text><Text style={base.value}>{formatDate(d.dueDate)}</Text></View>
            {d.company.abn && <View style={s.meta}><Text style={s.metaLabel}>Our ABN</Text><Text style={base.value}>{d.company.abn}</Text></View>}
          </View>
        </View>

        <View style={base.box}>
          <Text style={base.label}>Bill to</Text>
          <Text style={[base.value, { fontSize: 11 }]}>{d.client.name}</Text>
          <Text>{d.client.address}</Text>
          <Text style={{ color: GREY }}>Project: {d.client.project}</Text>
        </View>

        <View style={s.th}>
          <Text style={s.desc}>Description</Text>
          <Text style={s.amt}>Amount (ex GST)</Text>
        </View>
        {d.lines.map((l, i) => (
          <View key={i} style={s.tr} wrap={false}>
            <Text style={s.desc}>{l.description}</Text>
            <Text style={s.amt}>{formatMoney(l.amountCents)}</Text>
          </View>
        ))}

        <View style={s.totals} wrap={false}>
          <View style={s.totalRow}><Text>Subtotal (ex GST)</Text><Text>{formatMoney(d.subtotalCents)}</Text></View>
          <View style={s.totalRow}><Text>GST ({formatPercent(d.gstBps, 0)})</Text><Text>{formatMoney(d.gstCents)}</Text></View>
          <View style={s.grand}>
            <Text style={{ fontFamily: "Helvetica-Bold", fontSize: 13 }}>Total (inc GST)</Text>
            <Text style={{ fontFamily: "Helvetica-Bold", fontSize: 13 }}>{formatMoney(d.totalCents)}</Text>
          </View>
        </View>

        {(d.company.bankBsb || d.company.bankAccountNumber) && (
          <View style={s.pay} wrap={false}>
            <Text style={{ fontFamily: "Helvetica-Bold", fontSize: 11, marginBottom: 4 }}>How to pay</Text>
            <Text>Account name: {d.company.bankAccountName ?? d.company.companyName}</Text>
            <Text>BSB: {d.company.bankBsb ?? ""}     Account: {d.company.bankAccountNumber ?? ""}</Text>
            <Text style={{ color: GREY, marginTop: 4 }}>Please pay by {formatDate(d.dueDate)} and use {d.number} as the reference.</Text>
          </View>
        )}
        {d.notes && <Text style={{ marginTop: 14, color: GREY }}>{d.notes}</Text>}

        <PdfFooter left={`${d.number} · ${d.company.companyName}`} />
      </Page>
    </Document>
  );
}
