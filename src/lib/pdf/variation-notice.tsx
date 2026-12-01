import "server-only";
import { Document, Image, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import { base, GREY, LIGHT, PdfFooter, PdfHeader, RED } from "./common";
import { formatDate } from "@/lib/dates";
import { addGst, formatMoney, formatPercent, gstOn } from "@/lib/money";

const s = StyleSheet.create({
  grid: { flexDirection: "row", flexWrap: "wrap", marginBottom: 6 },
  cell: { width: "50%", marginBottom: 8, paddingRight: 8 },
  priceRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 4 },
  totalRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 6, borderTopWidth: 1, borderTopColor: "#D1D5DB", marginTop: 4 },
  photos: { flexDirection: "row", flexWrap: "wrap", marginHorizontal: -4 },
  photo: { width: "33.33%", padding: 4 },
  photoImg: { width: "100%", height: 130, objectFit: "cover", borderRadius: 4 },
  sigBox: { flexDirection: "row", marginTop: 8 },
  sigCol: { flex: 1, marginRight: 16 },
  sigLine: { borderBottomWidth: 1, borderBottomColor: "#111111", height: 34, marginBottom: 4 },
  badge: { color: "#FFFFFF", backgroundColor: RED, fontFamily: "Helvetica-Bold", fontSize: 9, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 3, alignSelf: "flex-start", marginBottom: 6 },
});

export type NoticeData = {
  company: { companyName: string; abn: string | null; address: string | null; phone: string | null; email: string | null };
  logo: { data: Buffer; format: "png" | "jpg" } | null;
  number: string;
  title: string;
  description: string;
  reason: string;
  trade: string;
  raisedAt: Date;
  raisedBy: string | null;
  extraDays: number;
  project: { name: string; siteAddress: string; clientName: string };
  clientPays: boolean;
  whoPaysText: string;
  costCents: number;
  priceCents: number;
  markupBps: number;
  gstBps: number;
  photos: { data: Buffer; format: "jpg" | "png" }[];
};

export function VariationNotice(d: NoticeData) {
  const gst = gstOn(d.priceCents, d.gstBps);
  return (
    <Document title={`${d.number} ${d.title}`} author={d.company.companyName}>
      <Page size="A4" style={base.page}>
        <PdfHeader logo={d.logo} company={d.company} />
        <Text style={s.badge}>VARIATION NOTICE</Text>
        <Text style={base.h1}>{d.number}: {d.title}</Text>
        <Text style={{ color: GREY, marginBottom: 12 }}>Date: {formatDate(d.raisedAt)}{d.raisedBy ? `   ·   Raised by: ${d.raisedBy}` : ""}</Text>

        <View style={[base.box, s.grid]}>
          <View style={s.cell}><Text style={base.label}>Project</Text><Text style={base.value}>{d.project.name}</Text></View>
          <View style={s.cell}><Text style={base.label}>Client</Text><Text style={base.value}>{d.project.clientName}</Text></View>
          <View style={s.cell}><Text style={base.label}>Site address</Text><Text style={base.value}>{d.project.siteAddress}</Text></View>
          <View style={s.cell}><Text style={base.label}>Trade</Text><Text style={base.value}>{d.trade}</Text></View>
          <View style={s.cell}><Text style={base.label}>Reason</Text><Text style={base.value}>{d.reason}</Text></View>
          <View style={s.cell}><Text style={base.label}>Extra time</Text><Text style={base.value}>{d.extraDays === 0 ? "No change to the finish date" : `${d.extraDays} ${d.extraDays === 1 ? "day" : "days"}`}</Text></View>
        </View>

        <Text style={base.h2}>What happened</Text>
        <Text>{d.description}</Text>

        <Text style={base.h2}>Price</Text>
        {d.clientPays ? (
          <View style={[base.box, { maxWidth: 300 }]}>
            <View style={s.priceRow}><Text>Price (ex GST)</Text><Text>{formatMoney(d.priceCents)}</Text></View>
            <View style={s.priceRow}><Text>GST ({formatPercent(d.gstBps, 0)})</Text><Text>{formatMoney(gst)}</Text></View>
            <View style={s.totalRow}><Text style={{ fontFamily: "Helvetica-Bold", fontSize: 12 }}>Total (inc GST)</Text><Text style={{ fontFamily: "Helvetica-Bold", fontSize: 12 }}>{formatMoney(addGst(d.priceCents, d.gstBps))}</Text></View>
          </View>
        ) : (
          <View style={[base.box, { maxWidth: 360 }]}>
            <Text style={{ fontFamily: "Helvetica-Bold" }}>No charge to the client.</Text>
            <Text style={{ color: GREY }}>{d.company.companyName} is covering this cost ({d.whoPaysText.toLowerCase()}).</Text>
          </View>
        )}

        <View wrap={false} style={{ marginTop: 18, borderWidth: 1, borderColor: "#D1D5DB", borderRadius: 6, padding: 12, backgroundColor: LIGHT }}>
          <Text style={{ fontFamily: "Helvetica-Bold", fontSize: 12, marginBottom: 4 }}>Client approval</Text>
          <Text style={{ color: GREY, marginBottom: 6 }}>
            {d.clientPays
              ? "By signing below, you approve this variation and agree to the price above being added to the contract."
              : "By signing below, you acknowledge this variation and any change to the finish date."}
          </Text>
          <View style={s.sigBox}>
            <View style={s.sigCol}><View style={s.sigLine} /><Text style={base.label}>Client signature</Text></View>
            <View style={s.sigCol}><View style={s.sigLine} /><Text style={base.label}>Name</Text></View>
            <View style={[s.sigCol, { marginRight: 0, flex: 0.6 }]}><View style={s.sigLine} /><Text style={base.label}>Date</Text></View>
          </View>
        </View>

        {d.photos.length > 0 && (
          <View wrap={false}>
            <Text style={base.h2}>Photos</Text>
            <View style={s.photos}>
              {d.photos.slice(0, 6).map((p, i) => (
                <View key={i} style={s.photo}>
                  {/* eslint-disable-next-line jsx-a11y/alt-text */}
                  <Image src={p} style={s.photoImg} />
                </View>
              ))}
            </View>
          </View>
        )}

        <PdfFooter left={`${d.number} · ${d.project.name}`} />
      </Page>
    </Document>
  );
}
