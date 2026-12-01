import { PageHeader } from "@/components/shared/page-header";
import { ProjectWizard } from "@/components/projects/project-wizard";
import { requireUser } from "@/lib/auth";
import { getActiveUsers, getSettings } from "@/lib/data";

export const metadata = { title: "New Project · Casava Construction Hub" };

export default async function NewProjectPage() {
  const [user, users, settings] = await Promise.all([requireUser(), getActiveUsers(), getSettings()]);
  return (
    <>
      <PageHeader title="New project" description="Three quick steps. You'll set up the budget straight after." />
      <ProjectWizard
        managers={users}
        gstBps={settings.gstRateBps}
        initial={{
          name: "", clientName: "", clientPhone: "", clientEmail: "", siteAddress: "",
          status: "QUOTED", startDate: "", targetFinishDate: "", contractValue: "",
          projectManagerId: user.role === "ADMIN" ? "" : user.id, notes: "",
        }}
      />
    </>
  );
}
