import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { exchangeCode } from "@/lib/google";
import { getLocale } from "@/lib/i18n/server";
import { acceptPendingInvite } from "@/lib/invite";
import { inviteDicts } from "@/lib/i18n/invite";
import { createSession } from "@/lib/session";

const COOKIE = "bb_google";

function validTimezone(tz: string | undefined) {
  if (!tz) return "UTC";
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return tz;
  } catch {
    return "UTC";
  }
}

export async function GET(req: NextRequest) {
  const base = process.env.APP_URL ?? req.nextUrl.origin;
  const fail = () => NextResponse.redirect(new URL("/login?error=google", base));
  const jar = await cookies();
  const raw = jar.get(COOKIE)?.value;
  jar.delete({ name: COOKIE, path: "/api/auth/google" });
  const code = req.nextUrl.searchParams.get("code");
  const state = req.nextUrl.searchParams.get("state");
  let saved: { state: string; verifier: string; tz: string };
  try {
    saved = JSON.parse(raw ?? "");
  } catch {
    return fail();
  }
  if (!code || !state || state !== saved.state) return fail();

  try {
    const profile = await exchangeCode(code, saved.verifier);
    let user =
      (await db.query.users.findFirst({ where: eq(users.googleId, profile.sub) })) ??
      (await db.query.users.findFirst({ where: eq(users.email, profile.email) }));
    let isNew = false;
    if (user && !user.googleId) {
      await db.update(users).set({ googleId: profile.sub }).where(eq(users.id, user.id));
    }
    if (!user) {
      [user] = await db
        .insert(users)
        .values({
          name: profile.name,
          email: profile.email,
          googleId: profile.sub,
          // No password: this account signs in with Google only.
          passwordHash: await bcrypt.hash(randomBytes(32).toString("hex"), 10),
          timezone: validTimezone(saved.tz),
          locale: await getLocale(),
        })
        .returning();
      isNew = true;
    }
    await createSession(user.id);
    const tried = isNew ? await acceptPendingInvite(user.id, inviteDicts[await getLocale()].who) : undefined;
    return NextResponse.redirect(new URL(isNew ? `/dashboard?welcome=1${tried ? `&added=${encodeURIComponent(tried)}` : ""}` : "/dashboard", base));
  } catch (err) {
    console.error("[google sign-in]", err);
    return fail();
  }
}
