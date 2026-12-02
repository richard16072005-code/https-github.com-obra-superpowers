"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { fail } from "@/lib/action-result";
import { ROLES } from "@/lib/roles";
import { parsePercent } from "@/lib/money";
import { formatAbn, isValidAbn } from "@/lib/abn";
import { formatBsb, isValidBsb } from "@/lib/invoicing";
import { savePhoto } from "@/lib/uploads";

const clean = (s: string | undefined) => (s ?? "").trim() || null;

export type CompanyInput = {
  companyName: string;
  abn: string;
  address: string;
  phone: string;
  email: string;
  gst: string;
  markup: string;
  contingency: string;
  invoiceTermsDays: string;
  billTermsDays: string;
  bankAccountName: string;
  bankBsb: string;
  bankAccountNumber: string;
};

export async function saveCompany(input: CompanyInput) {
  await requireUser();
  const errors: Record<string, string> = {};
  if (!input.companyName.trim()) errors.companyName = "Please enter the company name.";
  if (input.abn.trim() && !isValidAbn(input.abn)) errors.abn = "That ABN isn't valid. Check the 11 digits.";
  if (input.email.trim() && !/^\S+@\S+\.\S+$/.test(input.email.trim())) errors.email = "That email address doesn't look right.";
  const pct = (v: string, key: string, max: number) => {
    const bps = parsePercent(v);
    if (bps === null || bps < 0 || bps > max) errors[key] = `Please enter a percentage between 0 and ${max / 100}.`;
    return bps ?? 0;
  };
  const gstRateBps = pct(input.gst, "gst", 5000);
  const defaultMarkupBps = pct(input.markup, "markup", 20000);
  const defaultContingencyBps = pct(input.contingency, "contingency", 5000);
  const days = (v: string, key: string) => {
    const n = Number(v.trim() || "14");
    if (!Number.isInteger(n) || n < 0 || n > 120) errors[key] = "Please enter a number of days between 0 and 120.";
    return n;
  };
  const invoiceTermsDays = days(input.invoiceTermsDays, "invoiceTermsDays");
  const billTermsDays = days(input.billTermsDays, "billTermsDays");
  if (input.bankBsb.trim() && !isValidBsb(input.bankBsb)) errors.bankBsb = "A BSB is 6 digits, like 062-000.";
  if (Object.keys(errors).length) return fail("Please fix the highlighted fields.", errors);

  await db.companySettings.upsert({
    where: { id: 1 },
    update: {
      companyName: input.companyName.trim(), abn: input.abn.trim() ? formatAbn(input.abn) : null, address: clean(input.address),
      phone: clean(input.phone), email: clean(input.email), gstRateBps, defaultMarkupBps, defaultContingencyBps,
      invoiceTermsDays, billTermsDays, bankAccountName: clean(input.bankAccountName),
      bankBsb: input.bankBsb.trim() ? formatBsb(input.bankBsb) : null, bankAccountNumber: clean(input.bankAccountNumber),
    },
    create: {
      id: 1, companyName: input.companyName.trim(), abn: input.abn.trim() ? formatAbn(input.abn) : null, address: clean(input.address),
      phone: clean(input.phone), email: clean(input.email), gstRateBps, defaultMarkupBps, defaultContingencyBps,
      invoiceTermsDays, billTermsDays, bankAccountName: clean(input.bankAccountName),
      bankBsb: input.bankBsb.trim() ? formatBsb(input.bankBsb) : null, bankAccountNumber: clean(input.bankAccountNumber),
    },
  });
  revalidatePath("/", "layout");
  return { ok: true as const };
}

export async function uploadLogo(formData: FormData) {
  await requireUser();
  const file = formData.get("logo");
  if (!(file instanceof File) || file.size === 0) return fail("Please choose an image file.");
  if (!file.type.startsWith("image/")) return fail("The logo must be an image (PNG or JPG).");
  if (file.size > 5 * 1024 * 1024) return fail("That image is too big. Please use one under 5 MB.");
  // Keep PNG logos as PNG (transparency); savePhoto turns others into JPEG.
  let rel: string;
  if (file.type === "image/png") {
    const { saveUpload } = await import("@/lib/uploads");
    rel = await saveUpload("logo", file);
  } else rel = await savePhoto("logo", file);
  await db.companySettings.update({ where: { id: 1 }, data: { logoPath: rel } });
  revalidatePath("/", "layout");
  return { ok: true as const };
}

export async function resetLogo() {
  await requireUser();
  await db.companySettings.update({ where: { id: 1 }, data: { logoPath: "/logo.png" } });
  revalidatePath("/", "layout");
  return { ok: true as const };
}

// ---------------------------------------------------------------- users (Owner only)

export type UserInput = { id?: string; name: string; email: string; role: string; password: string; active: boolean };

export async function saveUser(input: UserInput) {
  const me = await requireUser(["OWNER"]);
  const errors: Record<string, string> = {};
  const email = input.email.trim().toLowerCase();
  if (!input.name.trim()) errors.name = "Please enter their name.";
  if (!/^\S+@\S+\.\S+$/.test(email)) errors.email = "Please enter a valid email address.";
  if (!(ROLES as readonly string[]).includes(input.role)) errors.role = "Please choose a role.";
  if (!input.id && input.password.length < 8) errors.password = "Passwords need at least 8 characters.";
  if (input.id && input.password && input.password.length < 8) errors.password = "Passwords need at least 8 characters.";
  const clash = await db.user.findUnique({ where: { email } });
  if (clash && clash.id !== input.id) errors.email = "Someone already uses that email.";
  if (input.id === me.id && (input.role !== "OWNER" || !input.active)) errors.role = "You can't remove your own Owner access.";
  if (Object.keys(errors).length) return fail("Please fix the highlighted fields.", errors);

  const data = { name: input.name.trim(), email, role: input.role, active: input.active };
  if (input.id) {
    await db.user.update({
      where: { id: input.id },
      data: { ...data, ...(input.password ? { passwordHash: await bcrypt.hash(input.password, 10) } : {}) },
    });
  } else {
    await db.user.create({ data: { ...data, passwordHash: await bcrypt.hash(input.password, 10) } });
  }
  revalidatePath("/settings");
  return { ok: true as const };
}

export async function changeMyPassword(current: string, next: string) {
  const me = await requireUser();
  const user = await db.user.findUnique({ where: { id: me.id } });
  if (!user || !(await bcrypt.compare(current, user.passwordHash))) return fail("Your current password isn't right.", { current: "Not right" });
  if (next.length < 8) return fail("Your new password needs at least 8 characters.", { next: "Too short" });
  await db.user.update({ where: { id: me.id }, data: { passwordHash: await bcrypt.hash(next, 10) } });
  return { ok: true as const };
}
