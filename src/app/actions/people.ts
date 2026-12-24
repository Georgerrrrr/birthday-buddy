"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import * as z from "zod";
import { db } from "@/db";
import { lovedOnes, users } from "@/db/schema";
import { requireUser, getLovedOne } from "@/lib/dal";
import { generateIdeas, type Ideas } from "@/lib/ideas";
import { giftsFromShots, shotsMode, takeShotQuota, type ShotImage } from "@/lib/profile-gifts";
import { getLocale, LOCALE_COOKIE } from "@/lib/i18n/server";
import { isLocale, type Locale } from "@/lib/i18n/dict";
import { shopLinks, type ShopLink } from "@/lib/shops";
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

export type IdeasWithLinks = Omit<Ideas, "gifts"> & { gifts: (Ideas["gifts"][number] & { links: ShopLink[] })[] };
export type IdeasResult = { ideas?: IdeasWithLinks; error?: string };

export async function withLinks(ideas: Ideas, locale: Locale): Promise<IdeasWithLinks> {
  return { ...ideas, gifts: await Promise.all(ideas.gifts.map(async (g) => ({ ...g, links: await shopLinks(g.title, locale) }))) };
}

export async function getIdeas(id: number, extra: string): Promise<IdeasResult> {
  const user = await requireUser();
  const person = await getLovedOne(user.id, id);
  if (!person) return { error: "notFound" };
  try {
    const locale = await getLocale();
    return { ideas: await withLinks(await generateIdeas(person, user.name, extra.slice(0, 500), locale), locale) };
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


/** Edit only the essentials: name, birthday, who they are. */
export async function updatePersonBasics(id: number, _: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const person = await getLovedOne(user.id, id);
  if (!person) return { message: "notFound" };
  const parsed = LovedOneSchema.safeParse({
    ...Object.fromEntries(formData),
    interests: person.interests,
    notes: person.notes,
  });
  if (!parsed.success) return { errors: z.flattenError(parsed.error).fieldErrors };
  const { name, birthDay, birthMonth, birthYear, relationship } = parsed.data;
  await db
    .update(lovedOnes)
    .set({ name, birthDay, birthMonth, birthYear, relationship })
    .where(and(eq(lovedOnes.id, id), eq(lovedOnes.userId, user.id)));
  revalidatePath("/dashboard");
  revalidatePath(`/people/${id}`);
  return { ok: true, message: "saved" };
}

/** Interests and description: what the gift ideas and wishes are based on. */
export async function updatePersonAbout(id: number, interests: string, notes: string): Promise<{ ok: boolean }> {
  const user = await requireUser();
  await db
    .update(lovedOnes)
    .set({ interests: interests.trim().slice(0, 500), notes: notes.trim().slice(0, 2000) })
    .where(and(eq(lovedOnes.id, id), eq(lovedOnes.userId, user.id)));
  revalidatePath(`/people/${id}`);
  return { ok: true };
}

/** When to remind about this one person. */
export async function setPersonRemindDays(id: number, days: number[]): Promise<{ ok: boolean }> {
  const user = await requireUser();
  const clean = [...new Set(days.filter((n) => Number.isInteger(n) && n >= 0 && n <= 60))].sort((a, b) => b - a);
  if (!clean.length) return { ok: false };
  await db
    .update(lovedOnes)
    .set({ remindDays: clean.join(",") })
    .where(and(eq(lovedOnes.id, id), eq(lovedOnes.userId, user.id)));
  revalidatePath(`/people/${id}`);
  return { ok: true };
}

/** Adds the ticked people from an import. Skips anyone already there with the same name and day. */
export async function importLovedOnes(
  items: { name: string; month: number; day: number; year: number | null }[],
): Promise<{ added: number }> {
  const user = await requireUser();
  const existing = await db.query.lovedOnes.findMany({ where: eq(lovedOnes.userId, user.id) });
  const have = new Set(existing.map((p) => `${p.name.toLowerCase()}|${p.birthMonth}|${p.birthDay}`));
  const rows: (typeof lovedOnes.$inferInsert)[] = [];
  for (const it of items.slice(0, 500)) {
    const parsed = LovedOneSchema.safeParse({
      name: it.name,
      birthMonth: it.month,
      birthDay: it.day,
      birthYear: it.year ?? "",
    });
    if (!parsed.success) continue;
    const k = `${parsed.data.name.toLowerCase()}|${parsed.data.birthMonth}|${parsed.data.birthDay}`;
    if (have.has(k)) continue;
    have.add(k);
    rows.push({ ...parsed.data, userId: user.id });
  }
  if (rows.length) await db.insert(lovedOnes).values(rows);
  revalidatePath("/dashboard");
  return { added: rows.length };
}

export type ShotsResult = { gifts?: (Ideas["gifts"][number] & { links: ShopLink[] })[]; error?: "notFound" | "noKey" | "badFiles" | "limit" | "busy" | "generic" };

const SHOT_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;

/** Gift ideas from screenshots the customer uploads. Nothing is saved: not the images, not what they show. */
export async function giftsFromScreenshots(id: number, budget: string, formData: FormData): Promise<ShotsResult> {
  const user = await requireUser();
  const person = await getLovedOne(user.id, id);
  if (!person) return { error: "notFound" };
  if (shotsMode(user.email) === "off") return { error: "noKey" };
  const files = formData.getAll("shots").filter((f): f is File => f instanceof File);
  if (files.length < 1 || files.length > 10) return { error: "badFiles" };
  const images: ShotImage[] = [];
  for (const f of files) {
    const mediaType = SHOT_TYPES.find((t) => t === f.type);
    if (!mediaType || f.size > 2_000_000) return { error: "badFiles" };
    images.push({ mediaType, data: Buffer.from(await f.arrayBuffer()).toString("base64") });
  }
  const quota = takeShotQuota(user.id);
  if (quota !== "ok") return { error: quota === "site" ? "busy" : "limit" };
  try {
    const locale = await getLocale();
    const gifts = await giftsFromShots(images, person.name, budget.slice(0, 40), locale);
    return { gifts: await Promise.all(gifts.map(async (g) => ({ ...g, links: await shopLinks(g.title, locale) }))) };
  } catch (err) {
    console.error("giftsFromScreenshots failed", err);
    return { error: "generic" };
  }
}
