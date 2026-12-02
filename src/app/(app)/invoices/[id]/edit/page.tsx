import { notFound, redirect } from "next/navigation";
import { PageHeader } from "@/components/shared/page-header";
import { InvoiceEditor } from "@/components/invoices/invoice-editor";
import { getSettings } from "@/lib/data";
import { editorProjects, loadInvoice } from "@/lib/invoice-data";
import { dateToInput } from "@/lib/dates";
import { centsToInput } from "@/lib/money";
import { invoiceNumber } from "@/lib/invoicing";

export default async function EditInvoicePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const inv = await loadInvoice(id);
  if (!inv) notFound();
  if (inv.status === "PAID") redirect(`/invoices/${id}`);
  const varIds = inv.lines.map((l) => l.variationId).filter((v): v is string => !!v);
  const [projects, settings] = await Promise.all([editorProjects(varIds), getSettings()]);
  return (
    <>
      <PageHeader title={`Edit ${invoiceNumber(inv.number)}`} description={`${inv.project.name} · ${inv.project.clientName}`} />
      <InvoiceEditor
        projects={projects}
        termsDays={settings.invoiceTermsDays}
        gstBps={settings.gstRateBps}
        editingStatus={inv.status}
        initial={{
          id: inv.id, projectId: inv.projectId, issueDate: dateToInput(inv.issueDate), dueDate: dateToInput(inv.dueDate),
          notes: inv.notes ?? "", send: false,
          lines: inv.lines.map((l) => ({ description: l.description, amount: centsToInput(l.amountCents), variationId: l.variationId ?? "" })),
        }}
      />
    </>
  );
}
