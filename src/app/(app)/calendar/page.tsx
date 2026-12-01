import Link from "next/link";
import { CalendarDays, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { ScheduleCalendar } from "@/components/calendar/schedule-calendar";
import { db } from "@/lib/db";
import { dateToInput, today } from "@/lib/dates";

export const metadata = { title: "Calendar · Casava Construction Hub" };

export default async function CalendarPage() {
  const now = today();
  const stages = await db.stage.findMany({
    where: { deletedAt: null, project: { deletedAt: null } },
    include: { project: true, trade: true },
    orderBy: { startDate: "asc" },
  });
  const projectMap = new Map(stages.map((s) => [s.projectId, s.project]));
  const projects = [...projectMap.values()].sort((a, b) => a.name.localeCompare(b.name));
  const add = (
    <Button asChild size="lg"><Link href="/projects"><Plus /> Add Stages to a Project</Link></Button>
  );

  return (
    <>
      <PageHeader title="Calendar" description="Every project's stages by month, week or as a list. Overdue stages are outlined in red." action={add} />
      {stages.length === 0 ? (
        <EmptyState icon={CalendarDays} title="Nothing on the calendar yet" action={add}>
          Stages come from each project&apos;s Schedule tab. Open a project and add its stages (demolition, framing, plaster…) to see them here.
        </EmptyState>
      ) : (
        <ScheduleCalendar
          todayIso={dateToInput(now)}
          projects={projects.map((p) => ({ id: p.id, name: p.name, colour: p.colour }))}
          stages={stages.map((s) => ({
            id: s.id, name: s.name, projectId: s.projectId, projectName: s.project.name, colour: s.project.colour,
            start: dateToInput(s.startDate), end: dateToInput(s.endDate), tradeName: s.trade?.businessName ?? null,
            done: !!s.completedAt, overdue: !s.completedAt && s.endDate < now,
          }))}
        />
      )}
    </>
  );
}
