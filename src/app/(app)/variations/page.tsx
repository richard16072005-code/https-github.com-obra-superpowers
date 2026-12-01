import { FilePlus2 } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";

export const metadata = { title: "Extra Costs (Variations) · Casava Construction Hub" };

export default function Page() {
  return (
    <>
      <PageHeader title="Extra Costs (Variations)" description="Track unexpected site issues and client changes that add cost to a job." />
      <EmptyState icon={FilePlus2} title="Extra costs will show here">
        <p>When something unexpected comes up on site, like a rotten subfloor or a client change, you&apos;ll record it here, send it to the client and track it through to payment.</p>
        <p className="mt-3 text-sm font-semibold uppercase tracking-wide text-muted">Coming in build step 5</p>
      </EmptyState>
    </>
  );
}
