import { Home } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";

export const metadata = { title: "Home · Casava Construction Hub" };

export default async function HomePage() {
  const user = await requireUser();
  const firstName = user.name.split(" ")[0];
  return (
    <>
      <PageHeader title={`G'day, ${firstName}`} description="Here's how the business is tracking today." />
      <EmptyState icon={Home} title="Your at-a-glance dashboard will show here">
        <p>
          Active projects, money in and out this month, extra costs waiting for the client, what&apos;s coming up in
          the next 14 days, and plain-English alerts.
        </p>
        <p className="mt-3 text-sm font-semibold uppercase tracking-wide text-muted">Coming in build step 8</p>
      </EmptyState>
    </>
  );
}
