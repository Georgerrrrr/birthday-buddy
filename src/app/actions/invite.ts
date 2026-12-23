"use server";

import { randomBytes } from "node:crypto";
import { and, eq, gt, sql } from "drizzle-orm";
import { cookies, headers } from "next/headers";
import { revalidatePath } from "next/cache";
import * as z from "zod";
import { db } from "@/db";
import { lovedOnes, users } from "@/db/schema";
import { requireUser } from "@/lib/dal";
import { getDict } from "@/lib/i18n/server";
import { inviteDicts } from "@/lib/i18n/invite";
import { connectFriends, findInviter, INVITE_COOKIE } from "@/lib/invite";
import { BirthdaySchema, JoinSchema, type FormState } from "@/lib/validation";

/** The signed-in person sets their own birthday; friends linked to them get it too. */
export async function saveOwnBirthday(_: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const parsed = BirthdaySchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { errors: z.flattenError(parsed.error).fieldErrors };
  await db.update(users).set(parsed.data).where(eq(users.id, user.id));
  await db.update(lovedOnes).set(parsed.data).where(eq(lovedOnes.linkedUserId, user.id));
  revalidatePath("/dashboard");
  return { ok: true, message: "saved" };
}

/** Public form on /join/<code>: a friend leaves their name and birthday for the inviter. No account needed. */
const hits = new Map<string, number[]>();
/** Simple per-visitor limit: 8 submissions an hour. */
function tooMany(key: string) {
  const now = Date.now();
  const list = (hits.get(key) ?? []).filter((t) => now - t < 3_600_000);
  list.push(now);
  hits.set(key, list);
  if (hits.size > 5000) hits.clear();
  return list.length > 8;
}

export async function joinViaInvite(code: string, _: FormState, formData: FormData): Promise<FormState> {
  const inviter = await findInviter(code);
  if (!inviter) return { message: "notFound" };
  // Spam guards: hidden field only bots fill, a limit per visitor, and a cap on new entries per inviter.
  if (formData.get("website")) return { ok: true, message: "done" };
  const h = await headers();
  const ip = (h.get("cf-connecting-ip") ?? h.get("x-forwarded-for") ?? "unknown").split(",")[0].trim();
  if (tooMany(ip)) return { message: "tooMany" };
  const recent = await db
    .select({ n: sql<number>`count(*)` })
    .from(lovedOnes)
    .where(and(eq(lovedOnes.userId, inviter.id), gt(lovedOnes.createdAt, new Date(Date.now() - 3_600_000))));
  if (Number(recent[0]?.n ?? 0) >= 20) return { message: "tooMany" };
  const parsed = JoinSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { errors: z.flattenError(parsed.error).fieldErrors };
  const { locale } = await getDict();
  const [row] = await db
    .insert(lovedOnes)
    .values({ ...parsed.data, userId: inviter.id, relationship: inviteDicts[locale].who })
    .returning({ id: lovedOnes.id });
  (await cookies()).set(INVITE_COOKIE, JSON.stringify({ code, rowId: row.id }), {
    httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 7,
    secure: process.env.NODE_ENV === "production",
  });
  return { ok: true, message: "done" };
}

/** A signed-in person opens someone's link: add each other. */
export async function addEachOther(code: string): Promise<FormState> {
  const user = await requireUser();
  const inviter = await findInviter(code);
  if (!inviter) return { message: "notFound" };
  const { locale } = await getDict();
  await connectFriends(user, inviter, undefined, inviteDicts[locale].who);
  revalidatePath("/dashboard");
  return { ok: true, message: "added" };
}

/** New link: the old one stops working at once. */
export async function regenerateInviteLink() {
  const user = await requireUser();
  await db.update(users).set({ inviteCode: randomBytes(6).toString("base64url") }).where(eq(users.id, user.id));
  revalidatePath("/dashboard");
}

/** The name friends see in invites. May be empty: then the invite has no name. */
export async function saveMyName(_: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const name = String(formData.get("myName") ?? "").trim().slice(0, 100);
  await db.update(users).set({ name, nameConfirmed: true }).where(eq(users.id, user.id));
  if (name) await db.update(lovedOnes).set({ name }).where(eq(lovedOnes.linkedUserId, user.id));
  revalidatePath("/dashboard");
  revalidatePath("/settings");
  revalidatePath("/people/new");
  return { ok: true, message: "saved" };
}
