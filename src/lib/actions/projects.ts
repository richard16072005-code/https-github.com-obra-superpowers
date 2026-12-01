"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { fail } from "@/lib/action-result";
import { PROJECT_COLOURS, PROJECT_STATUSES } from "@/lib/constants";
import { addDays, parseDateInput } from "@/lib/dates";
import { parseMoney } from "@/lib/money";
import { MAX_FILE_BYTES, saveUpload } from "@/lib/uploads";

// ---------------------------------------------------------------- projects

export type ProjectInput = {
  id?: string;
  name: string;
  clientName: string;
  clientPhone: string;
  clientEmail: string;
  siteAddress: string;
  status: string;
  startDate: string;
  targetFinishDate: string;
  contractValue: string; // dollars as typed
  projectManagerId: string;
  notes: string;
};

const clean = (s: string | undefined) => (s ?? "").trim() || null;

export async function saveProject(input: ProjectInput) {
  await requireUser();
  const errors: Record<string, string> = {};
  if (!input.name.trim()) errors.name = "Please give the job a name.";
  if (!input.clientName.trim()) errors.clientName = "Please enter the client's name.";
  if (!input.siteAddress.trim()) errors.siteAddress = "Please enter the site address.";
  if (!PROJECT_STATUSES.some((s) => s.code === input.status)) errors.status = "Please choose a status.";
  const start = input.startDate ? parseDateInput(input.startDate) : null;
  const finish = input.targetFinishDate ? parseDateInput(input.targetFinishDate) : null;
  if (input.startDate && !start) errors.startDate = "Please pick a valid date.";
  if (input.targetFinishDate && !finish) errors.targetFinishDate = "Please pick a valid date.";
  if (start && finish && finish < start) errors.targetFinishDate = "The finish date is before the start date.";
  const contract = input.contractValue.trim() === "" ? 0 : parseMoney(input.contractValue);
  if (contract === null || contract < 0) errors.contractValue = "Please enter the contract value in dollars, like 248000.";
  if (input.clientEmail.trim() && !/^\S+@\S+\.\S+$/.test(input.clientEmail.trim())) errors.clientEmail = "That email address doesn't look right.";
  if (Object.keys(errors).length) return fail("Please fix the highlighted fields.", errors);

  const data = {
    name: input.name.trim(),
    clientName: input.clientName.trim(),
    clientPhone: clean(input.clientPhone),
    clientEmail: clean(input.clientEmail),
    siteAddress: input.siteAddress.trim(),
    status: input.status,
    startDate: start,
    targetFinishDate: finish,
    contractValueCents: contract ?? 0,
    projectManagerId: input.projectManagerId || null,
    notes: clean(input.notes),
  };

  let id = input.id;
  if (id) {
    await db.project.update({ where: { id }, data });
  } else {
    // Give each new job the calendar colour used least so far
    const used = await db.project.groupBy({ by: ["colour"], _count: true, where: { deletedAt: null } });
    const count = (c: string) => used.find((u) => u.colour === c)?._count ?? 0;
    const colour = [...PROJECT_COLOURS].sort((a, b) => count(a) - count(b))[0];
    id = (await db.project.create({ data: { ...data, colour } })).id;
  }
  revalidatePath("/", "layout");
  return { ok: true as const, data: { id } };
}

// ---------------------------------------------------------------- schedule stages

export type StageInput = {
  id?: string;
  projectId: string;
  name: string;
  startDate: string;
  endDate: string;
  tradeId: string;
};

export async function saveStage(input: StageInput) {
  await requireUser();
  const errors: Record<string, string> = {};
  if (!input.name.trim()) errors.name = "Please name the stage.";
  const start = parseDateInput(input.startDate);
  const end = parseDateInput(input.endDate || input.startDate);
  if (!start) errors.startDate = "Please pick a start date.";
  if (!end) errors.endDate = "Please pick a finish date.";
  if (start && end && end < start) errors.endDate = "The finish date is before the start date.";
  if (Object.keys(errors).length) return fail("Please fix the highlighted fields.", errors);

  const data = { name: input.name.trim(), startDate: start!, endDate: end!, tradeId: input.tradeId || null };
  if (input.id) await db.stage.update({ where: { id: input.id }, data });
  else {
    const last = await db.stage.aggregate({ where: { projectId: input.projectId }, _max: { sortOrder: true } });
    await db.stage.create({ data: { ...data, projectId: input.projectId, sortOrder: (last._max.sortOrder ?? 0) + 1 } });
  }
  revalidatePath("/", "layout");
  return { ok: true as const };
}

export async function setStageDone(id: string, done: boolean) {
  await requireUser();
  await db.stage.update({ where: { id }, data: { completedAt: done ? new Date() : null } });
  revalidatePath("/", "layout");
  return { ok: true as const };
}

/** Move a stage to new dates (calendar drag). */
export async function rescheduleStage(id: string, startDate: string, endDate: string) {
  await requireUser();
  const start = parseDateInput(startDate);
  const end = parseDateInput(endDate);
  if (!start || !end || end < start) return fail("Those dates don't work. Please try again.");
  await db.stage.update({ where: { id }, data: { startDate: start, endDate: end } });
  revalidatePath("/", "layout");
  return { ok: true as const };
}

/**
 * Push a stage out by some days (after an extra cost adds time): its finish moves out,
 * and every later stage on the same job that isn't done yet moves out by the same amount.
 */
export async function pushStageOut(stageId: string, days: number) {
  await requireUser();
  if (!Number.isInteger(days) || days <= 0) return fail("Nothing to move.");
  const stage = await db.stage.findUnique({ where: { id: stageId } });
  if (!stage) return fail("That stage couldn't be found.");
  const later = await db.stage.findMany({
    where: { projectId: stage.projectId, deletedAt: null, completedAt: null, id: { not: stage.id }, startDate: { gt: stage.startDate } },
  });
  await db.$transaction([
    db.stage.update({ where: { id: stage.id }, data: { endDate: addDays(stage.endDate, days) } }),
    ...later.map((s) =>
      db.stage.update({ where: { id: s.id }, data: { startDate: addDays(s.startDate, days), endDate: addDays(s.endDate, days) } })
    ),
  ]);
  revalidatePath("/", "layout");
  return { ok: true as const, data: { moved: later.length + 1 } };
}

// ---------------------------------------------------------------- files

export async function uploadProjectFiles(projectId: string, formData: FormData) {
  const user = await requireUser();
  const files = formData.getAll("files").filter((f): f is File => f instanceof File && f.size > 0);
  if (files.length === 0) return fail("Please choose at least one file.");
  const tooBig = files.find((f) => f.size > MAX_FILE_BYTES);
  if (tooBig) return fail(`"${tooBig.name}" is too big. Files must be under 25 MB.`);
  for (const file of files) {
    const path = await saveUpload(`projects/${projectId}`, file);
    await db.projectFile.create({
      data: { projectId, path, originalName: file.name, mimeType: file.type || "application/octet-stream", sizeBytes: file.size, uploadedById: user.id },
    });
  }
  revalidatePath(`/projects/${projectId}/files`);
  return { ok: true as const, data: { count: files.length } };
}
