import Link from "next/link";
import { FolderKanban, MapPin, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { HelpTip } from "@/components/shared/help-tip";
import { Money, PercentBar, ProjectStatusBadge, profitTone, HealthLabel } from "@/components/shared/indicators";
import { getProjectsWithFinance } from "@/lib/data";
import { ACTIVE_PROJECT_STATUSES } from "@/lib/constants";
import { formatDate } from "@/lib/dates";
import { formatPercent } from "@/lib/money";
import { cn } from "@/lib/utils";

export const metadata = { title: "Projects · Casava Construction Hub" };

const FILTERS = [
  { key: "active", label: "Active", statuses: ACTIVE_PROJECT_STATUSES as string[] },
  { key: "quoted", label: "Quoted", statuses: ["QUOTED"] },
  { key: "complete", label: "Complete", statuses: ["COMPLETE"] },
  { key: "all", label: "All", statuses: null },
] as const;

export default async function ProjectsPage({ searchParams }: { searchParams: Promise<{ show?: string }> }) {
  const { show = "active" } = await searchParams;
  const all = await getProjectsWithFinance();
  const filter = FILTERS.find((f) => f.key === show) ?? FILTERS[0];
  const projects = filter.statuses ? all.filter((p) => (filter.statuses as readonly string[]).includes(p.status)) : all;

  const add = (
    <Button asChild size="lg">
      <Link href="/projects/new">
        <Plus /> New Project
      </Link>
    </Button>
  );

  if (all.length === 0)
    return (
      <>
        <PageHeader title="Projects" description="Every job, from quote to handover." action={add} />
        <EmptyState icon={FolderKanban} title="No projects yet" action={add}>
          Click <strong>+ New Project</strong> to add your first job. Everything else (budget, schedule, extra costs, profit) hangs off it.
        </EmptyState>
      </>
    );

  return (
    <>
      <PageHeader title="Projects" description="Every job, from quote to handover." action={add} />
      <nav className="mb-6 flex flex-wrap gap-2" aria-label="Show projects">
        {FILTERS.map((f) => {
          const count = f.statuses ? all.filter((p) => (f.statuses as readonly string[]).includes(p.status)).length : all.length;
          return (
            <Link
              key={f.key}
              href={`/projects?show=${f.key}`}
              aria-current={filter.key === f.key ? "page" : undefined}
              className={cn(
                "flex h-12 items-center rounded-full border-2 px-5 text-base font-semibold transition-colors duration-200",
                filter.key === f.key ? "border-ink bg-ink text-white" : "border-line hover:bg-surface"
              )}
            >
              {f.label} <span className="ml-2 opacity-70">{count}</span>
            </Link>
          );
        })}
      </nav>

      {projects.length === 0 ? (
        <p className="rounded-2xl bg-surface p-8 text-center text-lg text-muted">No {filter.label.toLowerCase()} projects right now.</p>
      ) : (
        <ul className="grid gap-5 lg:grid-cols-2">
          {projects.map((p) => {
            const f = p.finance;
            return (
              <li key={p.id}>
                <Link
                  href={`/projects/${p.id}`}
                  className="flex h-full overflow-hidden rounded-2xl border border-line bg-white shadow-soft transition-shadow duration-200 hover:shadow-md"
                >
                  <span className="w-2 shrink-0" style={{ background: p.colour }} aria-hidden />
                  <div className="min-w-0 flex-1 p-5">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <h2 className="text-xl font-bold">{p.name}</h2>
                      <ProjectStatusBadge status={p.status} />
                    </div>
                    <p className="mt-1 text-base text-muted">{p.clientName}</p>
                    <p className="mt-1 flex items-start gap-1.5 text-base text-muted">
                      <MapPin className="mt-1 size-4 shrink-0" aria-hidden /> {p.siteAddress}
                    </p>
                    {(p.startDate || p.targetFinishDate) && (
                      <p className="mt-1 text-base text-muted">
                        {formatDate(p.startDate) || "No start date"} → {formatDate(p.targetFinishDate) || "No finish date"}
                      </p>
                    )}
                    <dl className="mt-4 grid grid-cols-2 gap-4 border-t border-line pt-4">
                      <div>
                        <dt className="text-sm font-semibold text-muted">Contract (ex GST)</dt>
                        <dd className="text-lg font-bold"><Money cents={f.revenueCents} /></dd>
                      </div>
                      <div>
                        <dt className="text-sm font-semibold text-muted">Forecast profit</dt>
                        <dd className={cn("text-lg font-bold", { good: "text-green-700", warning: "text-warning-ink", danger: "text-danger" }[profitTone(f.forecastProfitCents, f.forecastMarginBps)])}>
                          <Money cents={f.forecastProfitCents} /> <span className="text-sm font-semibold">({formatPercent(f.forecastMarginBps)})</span>
                        </dd>
                      </div>
                      <div className="col-span-2">
                        <dt className="mb-1 flex items-center justify-between text-sm font-semibold text-muted">
                          <span>Budget used</span>
                          <HealthLabel health={f.budgetHealth} />
                        </dt>
                        <dd><PercentBar bps={f.budgetUsedBps} health={f.budgetHealth} /></dd>
                      </div>
                    </dl>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
      <p className="mt-6 flex items-center gap-2 text-base text-muted">
        How is forecast profit worked out?
        <HelpTip>
          What the job should make by the end: the contract plus approved extra costs, minus every budget line (or what&apos;s already spent and committed, if that&apos;s more).
        </HelpTip>
      </p>
    </>
  );
}
