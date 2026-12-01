import { HardHat } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";

export const metadata = { title: "Trades · Casava Construction Hub" };

export default function Page() {
  return (
    <>
      <PageHeader title="Trades" description="Your subcontractors: contact details, ABNs and insurance." />
      <EmptyState icon={HardHat} title="Your trades will show here">
        <p>Keep every subbie&apos;s phone, email, ABN and insurance expiry in one place. We&apos;ll warn you before insurance runs out.</p>
        <p className="mt-3 text-sm font-semibold uppercase tracking-wide text-muted">Coming in build step 3</p>
      </EmptyState>
    </>
  );
}
