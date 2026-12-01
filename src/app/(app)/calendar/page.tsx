import { CalendarDays } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";

export const metadata = { title: "Calendar · Casava Construction Hub" };

export default function Page() {
  return (
    <>
      <PageHeader title="Calendar" description="See every project's stages by month, week or as a list." />
      <EmptyState icon={CalendarDays} title="Your schedule will show here">
        <p>Each project&apos;s stages (demolition, framing, plaster and so on) appear here, coloured by project, with anything overdue clearly flagged.</p>
        <p className="mt-3 text-sm font-semibold uppercase tracking-wide text-muted">Coming in build step 7</p>
      </EmptyState>
    </>
  );
}
