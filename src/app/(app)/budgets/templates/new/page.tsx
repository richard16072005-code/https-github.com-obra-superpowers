import { PageHeader } from "@/components/shared/page-header";
import { TemplateForm } from "@/components/budgets/template-form";
import { BUDGET_CATEGORIES } from "@/lib/constants";

export const metadata = { title: "New Budget Template · Casava Construction Hub" };

export default function NewTemplatePage() {
  return (
    <>
      <PageHeader title="New budget template" description="A saved split you can reuse when setting up budgets for similar jobs." />
      <TemplateForm initial={{ name: "", description: "", lines: BUDGET_CATEGORIES.map((c) => ({ category: c.code, percent: "" })) }} />
    </>
  );
}
