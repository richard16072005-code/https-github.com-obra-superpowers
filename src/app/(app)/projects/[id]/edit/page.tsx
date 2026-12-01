import { notFound } from "next/navigation";
import { ProjectWizard } from "@/components/projects/project-wizard";
import { PageHeader } from "@/components/shared/page-header";
import { DeleteButton } from "@/components/shared/delete-button";
import { getActiveUsers, getSettings } from "@/lib/data";
import { db } from "@/lib/db";
import { dateToInput } from "@/lib/dates";
import { centsToInput } from "@/lib/money";

export default async function EditProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [p, users, settings] = await Promise.all([db.project.findFirst({ where: { id, deletedAt: null } }), getActiveUsers(), getSettings()]);
  if (!p) notFound();
  return (
    <>
      <PageHeader title={`Edit ${p.name}`} description="Change any details, then save on the last step." />
      <ProjectWizard
        managers={users}
        gstBps={settings.gstRateBps}
        initial={{
          id: p.id, name: p.name, clientName: p.clientName, clientPhone: p.clientPhone ?? "", clientEmail: p.clientEmail ?? "",
          siteAddress: p.siteAddress, status: p.status, startDate: dateToInput(p.startDate), targetFinishDate: dateToInput(p.targetFinishDate),
          contractValue: centsToInput(p.contractValueCents), projectManagerId: p.projectManagerId ?? "", notes: p.notes ?? "",
        }}
      />
      <div className="mx-auto mt-12 max-w-2xl rounded-2xl border-2 border-dashed border-line p-5">
        <h2 className="text-lg font-bold">Delete this project</h2>
        <p className="mb-4 mt-1 text-base text-muted">Removes the job, its budget, schedule, extra costs and money records from every page. You can undo straight after.</p>
        <DeleteButton kind="project" id={p.id} thing={p.name} redirectTo="/projects" label="Delete Project" />
      </div>
    </>
  );
}
