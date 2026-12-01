import Link from "next/link";
import { FilePlus2, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { StatCard } from "@/components/shared/indicators";
import { VariationList } from "@/components/variations/variation-list";
import { VariationFilters } from "@/components/variations/variation-filters";
import { db } from "@/lib/db";
import { summariseVariations } from "@/lib/finance";
import { formatMoney } from "@/lib/money";

export const metadata = { title: "Extra Costs (Variations) · Casava Construction Hub" };

export default async function VariationsPage({ searchParams }: { searchParams: Promise<{ project?: string; status?: string }> }) {
  const { project = "", status = "" } = await searchParams;
  const all = await db.variation.findMany({
    where: { deletedAt: null, project: { deletedAt: null } },
    include: { project: true, budgetLine: true, _count: { select: { photos: true } } },
    orderBy: [{ raisedAt: "desc" }],
  });
  const projects = await db.project.findMany({ where: { deletedAt: null }, orderBy: { name: "asc" }, select: { id: true, name: true } });
  const rows = all.filter((v) => (!project || v.projectId === project) && (!status || v.status === status));
  const s = summariseVariations(project ? all.filter((v) => v.projectId === project) : all);
  const drafts = (project ? all.filter((v) => v.projectId === project) : all).filter((v) => v.status === "DRAFT").length;

  const add = (
    <Button asChild size="lg">
      <Link href={project ? `/variations/new?project=${project}` : "/variations/new"}><Plus /> Add Extra Cost</Link>
    </Button>
  );

  if (all.length === 0)
    return (
      <>
        <PageHeader title="Extra Costs (Variations)" description="Unexpected site issues and client changes that add cost to a job." action={add} />
        <EmptyState icon={FilePlus2} title="No extra costs yet" action={add}>
          When something unexpected comes up on site (rotten subfloor, asbestos, a council requirement) or the client changes their mind, click <strong>+ Add Extra Cost</strong>.
        </EmptyState>
      </>
    );

  return (
    <>
      <PageHeader title="Extra Costs (Variations)" description="Unexpected site issues and client changes that add cost to a job." action={add} />
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Waiting on client" value={formatMoney(s.pendingPriceCents)} sub={`${s.pendingCount} sent, not decided yet`} tone={s.pendingCount ? "warning" : undefined} />
        <StatCard label="Approved" value={formatMoney(s.approvedPriceCents)} sub={`${s.approvedCount} approved (price to client)`} />
        <StatCard label="Passed on vs absorbed" value={formatMoney(s.passedOnCostCents)} sub={`passed on · ${formatMoney(s.absorbedCostCents)} absorbed by us`}
          help="Cost of approved extra costs the client is paying for, versus ones we're covering ourselves." />
        <StatCard label="Drafts" value={String(drafts)} sub="Not sent yet" />
      </div>
      <VariationFilters projects={projects} project={project} status={status} />
      {rows.length === 0 ? (
        <p className="rounded-2xl bg-surface p-8 text-center text-lg text-muted">No extra costs match those filters.</p>
      ) : (
        <VariationList
          rows={rows.map((v) => ({
            id: v.id, number: v.number, title: v.title, status: v.status, whoPays: v.whoPays, category: v.budgetLine?.category ?? null,
            costCents: v.costCents, priceCents: v.priceCents, raisedAt: v.raisedAt, projectName: v.project.name, projectColour: v.project.colour,
            photoCount: v._count.photos,
          }))}
        />
      )}
    </>
  );
}
