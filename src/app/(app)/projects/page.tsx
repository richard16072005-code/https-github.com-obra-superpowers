import { FolderKanban } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";

export const metadata = { title: "Projects · Casava Construction Hub" };

export default function Page() {
  return (
    <>
      <PageHeader title="Projects" description="Every job, from quote to handover." />
      <EmptyState icon={FolderKanban} title="Your jobs will live here">
        <p>Add each job once (client, site address, dates and contract value) and everything else (budget, schedule, extra costs, profit) hangs off it.</p>
        <p className="mt-3 text-sm font-semibold uppercase tracking-wide text-muted">Coming in build step 3</p>
      </EmptyState>
    </>
  );
}
