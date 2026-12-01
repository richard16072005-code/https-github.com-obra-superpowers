import { TrendingUp } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";

export const metadata = { title: "Profit & Loss · Casava Construction Hub" };

export default function Page() {
  return (
    <>
      <PageHeader title="Profit & Loss" description="Money In vs Money Out, per project and for the whole business." />
      <EmptyState icon={TrendingUp} title="Profit and loss will show here">
        <p>See what each job has brought in and paid out, your profit and margin, and a forecast of how each job will finish.</p>
        <p className="mt-3 text-sm font-semibold uppercase tracking-wide text-muted">Coming in build step 6</p>
      </EmptyState>
    </>
  );
}
