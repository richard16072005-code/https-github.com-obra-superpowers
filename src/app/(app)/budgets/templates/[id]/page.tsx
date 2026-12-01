import { notFound } from "next/navigation";
import { PageHeader } from "@/components/shared/page-header";
import { TemplateForm } from "@/components/budgets/template-form";
import { DeleteButton } from "@/components/shared/delete-button";
import { BUDGET_CATEGORIES } from "@/lib/constants";
import { bpsToInput } from "@/lib/money";
import { db } from "@/lib/db";

export default async function EditTemplatePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const t = await db.budgetTemplate.findFirst({ where: { id, deletedAt: null }, include: { lines: true } });
  if (!t) notFound();
  return (
    <>
      <PageHeader title={`Edit "${t.name}"`} action={<DeleteButton kind="template" id={t.id} thing={`the "${t.name}" template`} redirectTo="/budgets" />} />
      <TemplateForm
        initial={{
          id: t.id,
          name: t.name,
          description: t.description ?? "",
          lines: BUDGET_CATEGORIES.map((c) => {
            const l = t.lines.find((x) => x.category === c.code);
            return { category: c.code, percent: l ? bpsToInput(l.percentBps) : "" };
          }),
        }}
      />
    </>
  );
}
