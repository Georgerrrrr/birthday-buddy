import { createHmac, timingSafeEqual } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { reminderAcks } from "@/db/schema";

const key = () => process.env.SESSION_SECRET ?? "";
const sign = (body: string) => createHmac("sha256", key()).update(`seen:${body}`).digest("base64url").slice(0, 22);

/** A link token for one birthday occurrence. Works without logging in (email, Telegram, push button). */
export function seenToken(lovedOneId: number, birthdayDate: string) {
  const body = Buffer.from(`${lovedOneId}|${birthdayDate}`).toString("base64url");
  return `${body}.${sign(body)}`;
}

export function parseSeenToken(token: string): { lovedOneId: number; birthdayDate: string } | null {
  const [body, sig] = token.split(".");
  if (!body || !sig) return null;
  const want = sign(body);
  if (sig.length !== want.length || !timingSafeEqual(Buffer.from(sig), Buffer.from(want))) return null;
  const [id, date] = Buffer.from(body, "base64url").toString().split("|");
  if (!/^\d+$/.test(id ?? "") || !/^\d{4}-\d{2}-\d{2}:\d+$/.test(date ?? "")) return null;
  return { lovedOneId: Number(id), birthdayDate: date };
}

/** One confirmation per birthday and per reminder day, so "Seen" the day before doesn't silence the day itself. */
export const seenKey = (birthdayDate: string, daysBefore: number) => `${birthdayDate}:${daysBefore}`;

export async function markSeen(lovedOneId: number, birthdayDate: string, channel = "") {
  await db.insert(reminderAcks).values({ lovedOneId, birthdayDate, channel }).onConflictDoNothing();
}

export async function isSeen(lovedOneId: number, birthdayDate: string) {
  const rows = await db
    .select({ id: reminderAcks.id })
    .from(reminderAcks)
    .where(and(eq(reminderAcks.lovedOneId, lovedOneId), eq(reminderAcks.birthdayDate, birthdayDate)))
    .limit(1);
  return rows.length > 0;
}
