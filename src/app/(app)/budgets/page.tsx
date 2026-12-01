import { PieChart } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";

export const metadata = { title: "Budgets · Casava Construction Hub" };

export default function Page() {
  return (
    <>
      <PageHeader title="Budgets" description="Split each job's contract value across trades and keep an eye on spending." />
      <EmptyState icon={PieChart} title="Budgets will show here">
        <p>For each project you&apos;ll split the contract value across trades, then see budgeted, committed and spent side by side.</p>
        <p className="mt-3 text-sm font-semibold uppercase tracking-wide text-muted">Coming in build step 4</p>
      </EmptyState>
    </>
  );
}
