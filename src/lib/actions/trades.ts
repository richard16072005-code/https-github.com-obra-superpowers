"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { fail } from "@/lib/action-result";
import { TRADE_TYPES } from "@/lib/constants";
import { parseDateInput } from "@/lib/dates";
import { formatAbn, isValidAbn } from "@/lib/abn";
import { formatBsb, isValidBsb } from "@/lib/invoicing";

export type TradeInput = {
  id?: string;
  businessName: string;
  tradeType: string;
  contactName: string;
  phone: string;
  email: string;
  abn: string;
  insuranceExpiry: string; // yyyy-mm-dd or ""
  notes: string;
  bankAccountName: string;
  bankBsb: string;
  bankAccountNumber: string;
};

const clean = (s: string | undefined) => (s ?? "").trim() || null;

export async function saveTrade(input: TradeInput) {
  await requireUser();
  const errors: Record<string, string> = {};
  if (!input.businessName.trim()) errors.businessName = "Please enter the business name.";
  if (!TRADE_TYPES.some((t) => t.code === input.tradeType)) errors.tradeType = "Please choose what kind of trade this is.";
  if (input.email.trim() && !/^\S+@\S+\.\S+$/.test(input.email.trim())) errors.email = "That email address doesn't look right.";
  if (input.abn.trim() && !isValidAbn(input.abn)) errors.abn = "That ABN isn't valid. Check the 11 digits.";
  const expiry = input.insuranceExpiry ? parseDateInput(input.insuranceExpiry) : null;
  if (input.insuranceExpiry && !expiry) errors.insuranceExpiry = "Please pick a valid date.";
  if (input.bankBsb.trim() && !isValidBsb(input.bankBsb)) errors.bankBsb = "A BSB is 6 digits, like 062-000.";
  if (input.bankAccountNumber.trim() && !/^[\d\s-]{4,12}$/.test(input.bankAccountNumber.trim())) errors.bankAccountNumber = "That account number doesn't look right.";
  if (Object.keys(errors).length) return fail("Please fix the highlighted fields.", errors);

  const data = {
    businessName: input.businessName.trim(),
    tradeType: input.tradeType,
    contactName: clean(input.contactName),
    phone: clean(input.phone),
    email: clean(input.email),
    abn: input.abn.trim() ? formatAbn(input.abn) : null,
    insuranceExpiry: expiry,
    notes: clean(input.notes),
    bankAccountName: clean(input.bankAccountName),
    bankBsb: input.bankBsb.trim() ? formatBsb(input.bankBsb) : null,
    bankAccountNumber: clean(input.bankAccountNumber),
  };
  const trade = input.id
    ? await db.trade.update({ where: { id: input.id }, data })
    : await db.trade.create({ data });
  revalidatePath("/", "layout");
  return { ok: true as const, data: { id: trade.id } };
}
