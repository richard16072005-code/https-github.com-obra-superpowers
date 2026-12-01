import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { StyleSheet, Text, View, Image } from "@react-pdf/renderer";
import { readUpload } from "@/lib/uploads";

export const RED = "#E3262B";
export const INK = "#111111";
export const GREY = "#6B7280";
export const LIGHT = "#F5F5F5";

export const base = StyleSheet.create({
  page: { paddingTop: 36, paddingBottom: 56, paddingHorizontal: 40, fontFamily: "Helvetica", fontSize: 10, color: INK, lineHeight: 1.4 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", borderBottomWidth: 3, borderBottomColor: RED, paddingBottom: 12, marginBottom: 18 },
  logo: { width: 150, height: 45, objectFit: "contain" },
  company: { textAlign: "right", fontSize: 9, color: GREY },
  companyName: { fontFamily: "Helvetica-Bold", fontSize: 11, color: INK },
  h1: { fontFamily: "Helvetica-Bold", fontSize: 20, lineHeight: 1.2, marginBottom: 6 },
  h2: { fontFamily: "Helvetica-Bold", fontSize: 12, marginBottom: 6, marginTop: 14 },
  label: { fontSize: 8, color: GREY, textTransform: "uppercase", letterSpacing: 0.5 },
  value: { fontFamily: "Helvetica-Bold", fontSize: 10 },
  box: { backgroundColor: LIGHT, borderRadius: 6, padding: 10 },
  footer: { position: "absolute", bottom: 24, left: 40, right: 40, flexDirection: "row", justifyContent: "space-between", fontSize: 8, color: GREY },
});

export async function loadLogo(logoPath: string): Promise<{ data: Buffer; format: "png" | "jpg" } | null> {
  try {
    if (logoPath.startsWith("logo/")) {
      return { data: await readUpload(logoPath), format: logoPath.endsWith(".png") ? "png" : "jpg" };
    }
    return { data: await readFile(path.join(process.cwd(), "public", "logo.png")), format: "png" };
  } catch {
    return null;
  }
}

type Company = { companyName: string; abn: string | null; address: string | null; phone: string | null; email: string | null };

export function PdfHeader({ logo, company }: { logo: { data: Buffer; format: "png" | "jpg" } | null; company: Company }) {
  return (
    <View style={base.header} fixed>
      {/* eslint-disable-next-line jsx-a11y/alt-text */}
      {logo ? <Image src={logo} style={base.logo} /> : <Text style={base.companyName}>{company.companyName}</Text>}
      <View style={base.company}>
        <Text style={base.companyName}>{company.companyName}</Text>
        {company.abn && <Text>ABN {company.abn}</Text>}
        {company.address && <Text>{company.address}</Text>}
        {(company.phone || company.email) && <Text>{[company.phone, company.email].filter(Boolean).join("  ·  ")}</Text>}
      </View>
    </View>
  );
}

export function PdfFooter({ left }: { left: string }) {
  return (
    <View style={base.footer} fixed>
      <Text>{left}</Text>
      <Text render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`} />
    </View>
  );
}
