import { Settings } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";

export const metadata = { title: "Settings · Casava Construction Hub" };

export default function Page() {
  return (
    <>
      <PageHeader title="Settings" description="Company details, default percentages and who can sign in." />
      <EmptyState icon={Settings} title="Settings will show here">
        <p>Company details and logo, default GST, markup and contingency, user accounts and a Download backup button.</p>
        <p className="mt-3 text-sm font-semibold uppercase tracking-wide text-muted">Coming in build step 3</p>
      </EmptyState>
    </>
  );
}
