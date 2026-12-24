"use server";

import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import * as z from "zod";
import { db } from "@/db";
import { users } from "@/db/schema";
import { createSession, deleteSession } from "@/lib/session";
import { getLocale } from "@/lib/i18n/server";
import { acceptPendingInvite } from "@/lib/invite";
import { inviteDicts } from "@/lib/i18n/invite";
import { LoginSchema, SignupSchema, type FormState } from "@/lib/validation";

function validTimezone(tz: string | undefined) {
  if (!tz) return "UTC";
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return tz;
  } catch {
    return "UTC";
  }
}

export async function signup(_: FormState, formData: FormData): Promise<FormState> {
  const parsed = SignupSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { errors: z.flattenError(parsed.error).fieldErrors };
  const { name, email, password, phone, timezone } = parsed.data;

  const existing = await db.query.users.findFirst({ where: eq(users.email, email) });
  if (existing) return { errors: { email: ["emailTaken"] } };

  const [user] = await db
    .insert(users)
    .values({
      name,
      email,
      phone,
      notifySms: Boolean(phone),
      passwordHash: await bcrypt.hash(password, 10),
      timezone: validTimezone(timezone),
      locale: await getLocale(),
    })
    .returning({ id: users.id });

  await createSession(user.id);
  const tried = await acceptPendingInvite(user.id, inviteDicts[await getLocale()].who);
  redirect(`/dashboard?welcome=1${tried ? `&added=${encodeURIComponent(tried)}` : ""}`);
}

export async function login(_: FormState, formData: FormData): Promise<FormState> {
  const parsed = LoginSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { errors: z.flattenError(parsed.error).fieldErrors };
  const { email, password } = parsed.data;

  const user = await db.query.users.findFirst({ where: eq(users.email, email) });
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    return { message: "wrongLogin" };
  }
  await createSession(user.id);
  redirect("/dashboard");
}

export async function logout() {
  await deleteSession();
  redirect("/");
}
