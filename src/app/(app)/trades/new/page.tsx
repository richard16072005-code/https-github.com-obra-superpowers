import { PageHeader } from "@/components/shared/page-header";
import { TradeForm } from "@/components/trades/trade-form";

export const metadata = { title: "Add Trade · Casava Construction Hub" };

export default function NewTradePage() {
  return (
    <>
      <PageHeader title="Add a trade" description="Only the business name and trade type are needed. Add the rest when you have it." />
      <TradeForm />
    </>
  );
}
