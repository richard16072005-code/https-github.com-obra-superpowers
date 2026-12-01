import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, MapPin, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TabsNav } from "@/components/ui/tabs-nav";
import { ProjectStatusBadge } from "@/components/shared/indicators";
import { getProject } from "@/lib/data";

export default async function ProjectLayout({ children, params }: { children: React.ReactNode; params: Promise<{ id: string }> }) {
  const { id } = await params;
  const p = await getProject(id);
  if (!p) notFound();
  const base = `/projects/${p.id}`;
  return (
    <>
      <Link href="/projects" className="mb-3 inline-flex h-12 items-center gap-2 text-base font-semibold text-muted hover:text-ink">
        <ArrowLeft className="size-5" /> All projects
      </Link>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3">
            <span className="h-4 w-4 shrink-0 rounded-full" style={{ background: p.colour }} aria-hidden />
            <h1 className="text-3xl font-extrabold sm:text-4xl">{p.name}</h1>
            <ProjectStatusBadge status={p.status} />
          </div>
          <p className="mt-2 flex items-start gap-1.5 text-lg text-muted">
            <MapPin className="mt-1.5 size-5 shrink-0" aria-hidden /> {p.siteAddress} · {p.clientName}
          </p>
        </div>
        <Button asChild variant="secondary">
          <Link href={`/projects/${p.id}/edit`}>
            <Pencil /> Edit Project
          </Link>
        </Button>
      </div>
      <TabsNav
        tabs={[
          { href: base, label: "Overview", exact: true },
          { href: `${base}/schedule`, label: "Schedule" },
          { href: `${base}/budget`, label: "Budget" },
          { href: `${base}/variations`, label: "Extra Costs" },
          { href: `${base}/profit-loss`, label: "Profit & Loss" },
          { href: `${base}/files`, label: "Files" },
        ]}
      />
      {children}
    </>
  );
}
