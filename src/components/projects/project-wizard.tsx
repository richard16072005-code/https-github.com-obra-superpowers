"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { NativeSelect } from "@/components/ui/native-select";
import { Field, MoreDetails } from "@/components/forms/field";
import { MoneyInput } from "@/components/forms/money-input";
import { ChoiceCards, Wizard } from "@/components/forms/wizard";
import { PROJECT_STATUSES } from "@/lib/constants";
import { parseDateInput } from "@/lib/dates";
import { parseMoney } from "@/lib/money";
import { saveProject, type ProjectInput } from "@/lib/actions/projects";

const STATUS_HINTS: Record<string, string> = {
  QUOTED: "We've sent a quote, waiting to hear back",
  WON: "Client said yes, work hasn't started",
  IN_PROGRESS: "Work is happening on site",
  ON_HOLD: "Paused for now",
  COMPLETE: "Finished and handed over",
};

export function ProjectWizard({
  initial,
  managers,
  gstBps,
}: {
  initial: ProjectInput;
  managers: { id: string; name: string }[];
  gstBps: number;
}) {
  const router = useRouter();
  const [v, setV] = useState<ProjectInput>(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const editing = !!initial.id;
  const set = (k: keyof ProjectInput) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setV({ ...v, [k]: e.target.value });

  async function finish() {
    setSaving(true);
    const res = await saveProject(v);
    setSaving(false);
    if (!res.ok) {
      setErrors(res.fieldErrors ?? {});
      toast.error(res.error);
      return;
    }
    toast.success(editing ? "Project saved ✓" : `${v.name} created ✓`);
    router.push(editing ? `/projects/${res.data.id}` : `/projects/${res.data.id}/budget`);
    router.refresh();
  }

  return (
    <Wizard
      saving={saving}
      finishLabel={editing ? "Save Changes" : "Create Project"}
      onCancel={() => router.back()}
      onFinish={finish}
      steps={[
        {
          title: "The job",
          intro: "What's the job called, who's it for, and where is it?",
          validate: () =>
            !v.name.trim() ? "Please give the job a name." : !v.clientName.trim() ? "Please enter the client's name." : !v.siteAddress.trim() ? "Please enter the site address." : null,
          content: (
            <>
              <Field label="Job name" htmlFor="name" error={errors.name} hint="A short name everyone will recognise.">
                <Input id="name" value={v.name} onChange={set("name")} placeholder="e.g. Smith St Renovation" autoFocus />
              </Field>
              <Field label="Client name" htmlFor="clientName" error={errors.clientName}>
                <Input id="clientName" value={v.clientName} onChange={set("clientName")} placeholder="e.g. Jo Smith" autoComplete="off" />
              </Field>
              <Field label="Site address" htmlFor="siteAddress" error={errors.siteAddress}>
                <Input id="siteAddress" value={v.siteAddress} onChange={set("siteAddress")} placeholder="e.g. 27 Smith Street, Marrickville NSW 2204" autoComplete="off" />
              </Field>
              <MoreDetails open={!!(initial.clientPhone || initial.clientEmail)}>
                <Field label="Client phone" htmlFor="clientPhone" optional>
                  <Input id="clientPhone" type="tel" inputMode="tel" value={v.clientPhone} onChange={set("clientPhone")} placeholder="e.g. 0412 345 678" />
                </Field>
                <Field label="Client email" htmlFor="clientEmail" optional error={errors.clientEmail}>
                  <Input id="clientEmail" type="email" inputMode="email" value={v.clientEmail} onChange={set("clientEmail")} placeholder="e.g. jo@email.com" />
                </Field>
              </MoreDetails>
            </>
          ),
        },
        {
          title: "Where is it up to?",
          intro: "Pick the status and the dates. You can change these any time.",
          validate: () => {
            const s = v.startDate ? parseDateInput(v.startDate) : null;
            const f = v.targetFinishDate ? parseDateInput(v.targetFinishDate) : null;
            if (s && f && f < s) return "The target finish date is before the start date.";
            return null;
          },
          content: (
            <>
              <Field label="Status" error={errors.status}>
                <ChoiceCards
                  name="status"
                  value={v.status}
                  onChange={(status) => setV({ ...v, status })}
                  columns={2}
                  options={PROJECT_STATUSES.map((s) => ({ value: s.code, label: s.label, hint: STATUS_HINTS[s.code] }))}
                />
              </Field>
              <div className="grid gap-5 sm:grid-cols-2">
                <Field label="Start date" htmlFor="startDate" optional error={errors.startDate}>
                  <Input id="startDate" type="date" value={v.startDate} onChange={set("startDate")} />
                </Field>
                <Field label="Target finish date" htmlFor="targetFinishDate" optional error={errors.targetFinishDate}>
                  <Input id="targetFinishDate" type="date" value={v.targetFinishDate} onChange={set("targetFinishDate")} />
                </Field>
              </div>
            </>
          ),
        },
        {
          title: "Money and who's running it",
          intro: "The contract price and the project manager.",
          validate: () => (v.contractValue.trim() && parseMoney(v.contractValue) === null ? "Please enter the contract value in dollars, like 248000." : null),
          content: (
            <>
              <Field
                label="Contract value (ex GST)"
                htmlFor="contractValue"
                error={errors.contractValue}
                help="The price the client signed for, NOT including GST. We work out the GST for you. Extra costs (variations) are added on top later."
              >
                <MoneyInput id="contractValue" value={v.contractValue} onChange={(contractValue) => setV({ ...v, contractValue })} placeholder="e.g. 248,000" showIncGst gstBps={gstBps} />
              </Field>
              <Field label="Project manager" htmlFor="projectManagerId">
                <NativeSelect id="projectManagerId" value={v.projectManagerId} onChange={set("projectManagerId")}>
                  <option value="">Not assigned yet</option>
                  {managers.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </NativeSelect>
              </Field>
              <MoreDetails open={!!initial.notes}>
                <Field label="Notes" htmlFor="notes" optional>
                  <Textarea id="notes" value={v.notes} onChange={set("notes")} placeholder="e.g. Site closed 21 Dec – 8 Jan. Key in lockbox, code 1234." />
                </Field>
              </MoreDetails>
            </>
          ),
        },
      ]}
    />
  );
}
