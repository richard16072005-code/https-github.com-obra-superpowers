import Link from "next/link";
import { HardHat, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { TradesList } from "@/components/trades/trades-list";
import { InsuranceBadge } from "@/components/trades/insurance-badge";
import { getTrades } from "@/lib/data";

export const metadata = { title: "Trades · Casava Construction Hub" };

export default async function TradesPage() {
  const trades = await getTrades();
  const add = (
    <Button asChild size="lg">
      <Link href="/trades/new">
        <Plus /> Add Trade
      </Link>
    </Button>
  );
  return (
    <>
      <PageHeader title="Trades" description="Your subcontractors and suppliers: contact details, ABNs and insurance." action={add} />
      {trades.length === 0 ? (
        <EmptyState icon={HardHat} title="No trades yet" action={add}>
          Click <strong>+ Add Trade</strong> to add your first subbie. Keep their phone, ABN and insurance date here and
          we&apos;ll warn you before their insurance runs out.
        </EmptyState>
      ) : (
        <TradesList
          trades={trades.map((t) => ({
            id: t.id,
            businessName: t.businessName,
            tradeType: t.tradeType,
            contactName: t.contactName,
            phone: t.phone,
            email: t.email,
            badge: <InsuranceBadge expiry={t.insuranceExpiry} />,
          }))}
        />
      )}
    </>
  );
}
