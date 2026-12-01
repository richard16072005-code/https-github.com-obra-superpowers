import { PageHeader } from "@/components/shared/page-header";
import { VariationWizard } from "@/components/variations/variation-wizard";
import { getSettings } from "@/lib/data";
import { wizardData } from "@/lib/variation-data";
import { bpsToInput } from "@/lib/money";

export const metadata = { title: "Add Extra Cost · Casava Construction Hub" };

export default async function NewVariationPage({ searchParams }: { searchParams: Promise<{ project?: string }> }) {
  const { project } = await searchParams;
  const [{ projects, trades }, settings] = await Promise.all([wizardData(), getSettings()]);
  const pre = projects.find((p) => p.id === project);
  return (
    <>
      <PageHeader title="Add an extra cost" description={pre ? `For ${pre.name}. A few quick questions.` : "Something unexpected on site, or the client wants a change. A few quick questions."} />
      <VariationWizard
        projects={projects}
        trades={trades}
        gstBps={settings.gstRateBps}
        initial={{
          projectId: pre?.id ?? "", title: "", description: "", category: "", tradeId: "", reason: "",
          cost: "", extraDays: "0", stageId: "", whoPays: "CLIENT", markup: bpsToInput(settings.defaultMarkupBps),
        }}
      />
    </>
  );
}
