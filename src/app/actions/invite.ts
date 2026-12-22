"use server";

import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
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
export async function joinViaInvite(code: string, _: FormState, formData: FormData): Promise<FormState> {
  const inviter = await findInviter(code);
  if (!inviter) return { message: "notFound" };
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
