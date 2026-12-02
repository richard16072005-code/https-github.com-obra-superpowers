import { PageHeader } from "@/components/shared/page-header";
import { InvoiceEditor } from "@/components/invoices/invoice-editor";
import { getSettings } from "@/lib/data";
import { editorProjects } from "@/lib/invoice-data";
import { addDays, dateToInput, today } from "@/lib/dates";
import { centsToInput } from "@/lib/money";

export const metadata = { title: "New Invoice · Casava Construction Hub" };

export default async function NewInvoicePage({ searchParams }: { searchParams: Promise<{ project?: string; variation?: string }> }) {
  const { project, variation } = await searchParams;
  const [projects, settings] = await Promise.all([editorProjects(), getSettings()]);
  const pre = projects.find((p) => p.id === project);
  const extra = pre?.extras.find((x) => x.id === variation);
  const now = today();
  return (
    <>
      <PageHeader title="New invoice" description="A tax invoice for your client. Amounts are entered ex GST; GST is added for you." />
      <InvoiceEditor
        projects={projects}
        termsDays={settings.invoiceTermsDays}
        gstBps={settings.gstRateBps}
        initial={{
          projectId: pre?.id ?? "",
          issueDate: dateToInput(now),
          dueDate: dateToInput(addDays(now, settings.invoiceTermsDays)),
          notes: "",
          send: false,
          lines: extra ? [{ description: extra.label, amount: centsToInput(extra.priceCents), variationId: extra.id }] : [{ description: "", amount: "", variationId: "" }],
        }}
      />
    </>
  );
}
