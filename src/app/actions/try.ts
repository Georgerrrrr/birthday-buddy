"use server";

import { cookies, headers } from "next/headers";
import { builtinIdeas } from "@/lib/ideas-builtin";
import { nextBirthday, todayIn } from "@/lib/birthdays";
import { getLocale } from "@/lib/i18n/server";
import { TRY_COOKIE, tryEnabled } from "@/lib/try";
import { JoinSchema } from "@/lib/validation";

export type TryResult = { ok: true; name: string; days: number; turning: number | null; gift: { title: string; why: string }; wish: string } | { ok: false; message: "invalid" | "tooMany" };

const hits = new Map<string, number[]>();
function tooMany(key: string) {
  const now = Date.now();
  const list = (hits.get(key) ?? []).filter((t) => now - t < 3_600_000);
  list.push(now);
  hits.set(key, list);
  if (hits.size > 5000) hits.clear();
  return list.length > 30;
}

/** Try-out before sign-up: nothing is stored on the server. The entry waits in a cookie and is added to the account after sign-up. */
export async function tryOut(formData: FormData): Promise<TryResult> {
  if (!tryEnabled()) return { ok: false, message: "invalid" };
  const h = await headers();
  const ip = (h.get("cf-connecting-ip") ?? h.get("x-forwarded-for") ?? "unknown").split(",")[0].trim();
  if (tooMany(ip)) return { ok: false, message: "tooMany" };
  const parsed = JoinSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ok: false, message: "invalid" };
  const p = parsed.data;
  const locale = await getLocale();
  const tz = h.get("cf-timezone") ?? "Europe/Sofia";
  const today = todayIn(tz);
  const next = nextBirthday({ birthMonth: p.birthMonth, birthDay: p.birthDay, birthYear: p.birthYear ?? null }, today);
  const ideas = builtinIdeas({ name: p.name, relationship: "", interests: "", notes: "", turning: next.turning }, locale);
  (await cookies()).set(TRY_COOKIE, JSON.stringify({ n: p.name, m: p.birthMonth, d: p.birthDay, y: p.birthYear ?? null }), {
    httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 7, secure: process.env.NODE_ENV === "production",
  });
  return {
    ok: true, name: p.name, days: next.daysUntil, turning: next.turning,
    gift: { title: ideas.gifts[0].title, why: ideas.gifts[0].why },
    wish: ideas.wishes[0]?.text ?? "",
  };
}
