import Link from "next/link";
import { notFound } from "next/navigation";
import { FilePlus2, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/shared/empty-state";
import { StatCard } from "@/components/shared/indicators";
import { VariationList } from "@/components/variations/variation-list";
import { db } from "@/lib/db";
import { summariseVariations } from "@/lib/finance";
import { formatMoney } from "@/lib/money";

export default async function ProjectVariationsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const project = await db.project.findFirst({ where: { id, deletedAt: null } });
  if (!project) notFound();
  const vs = await db.variation.findMany({
    where: { projectId: id, deletedAt: null },
    include: { budgetLine: true, _count: { select: { photos: true } } },
    orderBy: { number: "desc" },
  });
  const s = summariseVariations(vs);
  const add = (
    <Button asChild size="lg"><Link href={`/variations/new?project=${id}`}><Plus /> Add Extra Cost</Link></Button>
  );
  if (vs.length === 0)
    return (
      <EmptyState icon={FilePlus2} title="No extra costs on this job" action={add}>
        Found something unexpected on site, or the client wants a change? Click <strong>+ Add Extra Cost</strong>.
      </EmptyState>
    );
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="text-lg text-muted">Every extra cost on this job, newest first.</p>
        {add}
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total raised" value={formatMoney(s.raisedCostCents)} sub={`${s.count} extra costs (our cost, excl. rejected)`} />
        <StatCard label="Approved" value={formatMoney(s.approvedPriceCents)} sub={`${s.approvedCount} approved (price to client)`} />
        <StatCard label="Waiting on client" value={formatMoney(s.pendingPriceCents)} sub={`${s.pendingCount} sent, not decided`} tone={s.pendingCount ? "warning" : undefined} />
        <StatCard label="Passed on / absorbed" value={`${formatMoney(s.passedOnCostCents)}`} sub={`passed on to client · ${formatMoney(s.absorbedCostCents)} absorbed by us`}
          help="Our cost of approved extra costs: what the client is paying for, versus what we're covering ourselves." />
      </div>
      <VariationList
        rows={vs.map((v) => ({
          id: v.id, number: v.number, title: v.title, status: v.status, whoPays: v.whoPays, category: v.budgetLine?.category ?? null,
          costCents: v.costCents, priceCents: v.priceCents, raisedAt: v.raisedAt, photoCount: v._count.photos,
        }))}
      />
    </div>
  );
}
