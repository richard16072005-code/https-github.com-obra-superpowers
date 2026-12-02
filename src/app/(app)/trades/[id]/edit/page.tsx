import { notFound } from "next/navigation";
import { PageHeader } from "@/components/shared/page-header";
import { TradeForm } from "@/components/trades/trade-form";
import { db } from "@/lib/db";
import { dateToInput } from "@/lib/dates";

export default async function EditTradePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const t = await db.trade.findFirst({ where: { id, deletedAt: null } });
  if (!t) notFound();
  return (
    <>
      <PageHeader title={`Edit ${t.businessName}`} />
      <TradeForm
        initial={{
          id: t.id,
          businessName: t.businessName,
          tradeType: t.tradeType,
          contactName: t.contactName ?? "",
          phone: t.phone ?? "",
          email: t.email ?? "",
          abn: t.abn ?? "",
          insuranceExpiry: dateToInput(t.insuranceExpiry),
          notes: t.notes ?? "",
          bankAccountName: t.bankAccountName ?? "",
          bankBsb: t.bankBsb ?? "",
          bankAccountNumber: t.bankAccountNumber ?? "",
        }}
      />
    </>
  );
}
