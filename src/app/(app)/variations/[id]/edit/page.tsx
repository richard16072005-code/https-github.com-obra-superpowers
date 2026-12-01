import { notFound, redirect } from "next/navigation";
import { PageHeader } from "@/components/shared/page-header";
import { VariationWizard } from "@/components/variations/variation-wizard";
import { getSettings } from "@/lib/data";
import { wizardData } from "@/lib/variation-data";
import { db } from "@/lib/db";
import { bpsToInput, centsToInput } from "@/lib/money";
import { variationNumber } from "@/lib/constants";
import { isEditable } from "@/lib/variation-flow";

export default async function EditVariationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const v = await db.variation.findFirst({ where: { id, deletedAt: null }, include: { budgetLine: true } });
  if (!v) notFound();
  if (!isEditable(v.status)) redirect(`/variations/${id}`);
  const [{ projects, trades }, settings] = await Promise.all([wizardData(), getSettings()]);
  return (
    <>
      <PageHeader title={`Edit ${variationNumber(v.number)}`} description={v.title} />
      <VariationWizard
        editing
        projects={projects}
        trades={trades}
        gstBps={settings.gstRateBps}
        initial={{
          id: v.id, projectId: v.projectId, title: v.title, description: v.description, category: v.budgetLine?.category ?? "",
          tradeId: v.tradeId ?? "", reason: v.reason, cost: centsToInput(v.costCents), extraDays: String(v.extraDays),
          stageId: v.stageId ?? "", whoPays: v.whoPays, markup: bpsToInput(v.whoPays === "CLIENT" ? v.markupBps : settings.defaultMarkupBps),
        }}
      />
    </>
  );
}
