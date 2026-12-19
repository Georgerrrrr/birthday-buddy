"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import * as z from "zod";
import { db } from "@/db";
import { lovedOnes, users } from "@/db/schema";
import { requireUser, getLovedOne } from "@/lib/dal";
import { generateIdeas, type Ideas } from "@/lib/ideas";
import { getLocale, LOCALE_COOKIE } from "@/lib/i18n/server";
import { isLocale } from "@/lib/i18n/dict";
import { cookies } from "next/headers";
import { getCurrentUser } from "@/lib/dal";
import { LovedOneSchema, SettingsSchema, type FormState } from "@/lib/validation";

export async function addLovedOne(_: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const parsed = LovedOneSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { errors: z.flattenError(parsed.error).fieldErrors };
  await db.insert(lovedOnes).values({ ...parsed.data, userId: user.id });
  revalidatePath("/dashboard");
  redirect(`/dashboard?added=${encodeURIComponent(parsed.data.name)}`);
}

export async function updateLovedOne(
  id: number,
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requireUser();
  const parsed = LovedOneSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { errors: z.flattenError(parsed.error).fieldErrors };
  await db
    .update(lovedOnes)
    .set(parsed.data)
    .where(and(eq(lovedOnes.id, id), eq(lovedOnes.userId, user.id)));
  revalidatePath("/dashboard");
  revalidatePath(`/people/${id}`);
  return { ok: true, message: "saved" };
}

export async function deleteLovedOne(id: number) {
  const user = await requireUser();
  await db.delete(lovedOnes).where(and(eq(lovedOnes.id, id), eq(lovedOnes.userId, user.id)));
  revalidatePath("/dashboard");
  redirect("/dashboard");
}

export async function updateSettings(_: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const parsed = SettingsSchema.safeParse({
    phone: formData.get("phone") ?? "",
    timezone: formData.get("timezone"),
    notifyEmail: formData.get("notifyEmail") === "on",
    notifySms: formData.get("notifySms") === "on",
    notifyCall: formData.get("notifyCall") === "on",
    notifyPush: formData.get("notifyPush") === "on",
    notifyTelegram: formData.get("notifyTelegram") === "on",
    reminderDays: formData.getAll("reminderDays"),
  });
  if (!parsed.success) return { errors: z.flattenError(parsed.error).fieldErrors };
  const d = parsed.data;
  if ((d.notifySms || d.notifyCall) && !d.phone) {
    return { errors: { phone: ["phoneNeeded"] } };
  }
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: d.timezone });
  } catch {
    return { errors: { timezone: ["timezoneUnknown"] } };
  }
  await db
    .update(users)
    .set({
      phone: d.phone,
      timezone: d.timezone,
      notifyEmail: d.notifyEmail,
      notifySms: d.notifySms,
      notifyCall: d.notifyCall,
      notifyPush: d.notifyPush,
      notifyTelegram: d.notifyTelegram,
      reminderDays: [...new Set(d.reminderDays)].sort((a, b) => b - a).join(","),
    })
    .where(eq(users.id, user.id));
  revalidatePath("/settings");
  return { ok: true, message: "saved" };
}

export type IdeasResult = { ideas?: Ideas; error?: string };

export async function getIdeas(id: number, extra: string): Promise<IdeasResult> {
  const user = await requireUser();
  const person = await getLovedOne(user.id, id);
  if (!person) return { error: "notFound" };
  try {
    return { ideas: await generateIdeas(person, user.name, extra.slice(0, 500), await getLocale()) };
  } catch (err) {
    console.error("generateIdeas failed", err);
    return { error: "generic" };
  }
}

export async function setLocale(locale: string) {
  if (!isLocale(locale)) return;
  (await cookies()).set(LOCALE_COOKIE, locale, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  const user = await getCurrentUser();
  if (user) await db.update(users).set({ locale }).where(eq(users.id, user.id));
  revalidatePath("/", "layout");
}
