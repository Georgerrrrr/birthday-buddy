"use server";

import { randomBytes } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import * as z from "zod";
import { db } from "@/db";
import { lovedOnes, pushSubscriptions, users, type LovedOne } from "@/db/schema";
import { nextBirthday, todayIn } from "@/lib/birthdays";
import { composeReminder } from "@/lib/reminders";
import { requireUser } from "@/lib/dal";
import { dicts } from "@/lib/i18n/dict";
import { getLocale } from "@/lib/i18n/server";
import { deliver, providers, userChannels, type Channel } from "@/lib/notify";

export async function startTelegramLink(): Promise<{ url?: string; error?: string }> {
  const user = await requireUser();
  const bot = process.env.TELEGRAM_BOT_USERNAME;
  if (!providers().telegram || !bot) return { error: "telegramNotSetUp" };
  const code = randomBytes(18).toString("base64url");
  await db.update(users).set({ telegramLinkCode: code }).where(eq(users.id, user.id));
  return { url: `https://t.me/${bot.replace(/^@/, "")}?start=${code}` };
}

export async function disconnectTelegram() {
  const user = await requireUser();
  await db.update(users).set({ telegramChatId: null, telegramLinkCode: null }).where(eq(users.id, user.id));
  revalidatePath("/settings");
}

export async function telegramStatus(): Promise<{ connected: boolean }> {
  const user = await requireUser();
  return { connected: Boolean(user.telegramChatId) };
}

const SubscriptionSchema = z.object({
  endpoint: z.url(),
  keys: z.object({ p256dh: z.string().min(1), auth: z.string().min(1) }),
});

export async function savePushSubscription(sub: unknown) {
  const user = await requireUser();
  const parsed = SubscriptionSchema.safeParse(sub);
  if (!parsed.success) return { error: "generic" };
  const { endpoint, keys } = parsed.data;
  await db
    .insert(pushSubscriptions)
    .values({ userId: user.id, endpoint, p256dh: keys.p256dh, auth: keys.auth })
    .onConflictDoUpdate({
      target: pushSubscriptions.endpoint,
      set: { userId: user.id, p256dh: keys.p256dh, auth: keys.auth },
    });
  // Turning notifications on for a device means they want them.
  if (!user.notifyPush) await db.update(users).set({ notifyPush: true }).where(eq(users.id, user.id));
  revalidatePath("/settings");
  return { ok: true };
}

export async function removePushSubscription(endpoint: string) {
  const user = await requireUser();
  await db
    .delete(pushSubscriptions)
    .where(and(eq(pushSubscriptions.userId, user.id), eq(pushSubscriptions.endpoint, endpoint)));
  revalidatePath("/settings");
}

export type TestResult = { channel: Channel; status: "sent" | "logged" | "failed"; error?: string };

export async function sendTestReminder(): Promise<{ results: TestResult[] }> {
  const signedIn = await requireUser();
  // The test is in the language the site is shown in right now, and so are later reminders.
  const locale = await getLocale();
  if (signedIn.locale !== locale) await db.update(users).set({ locale }).where(eq(users.id, signedIn.id));
  const user = { ...signedIn, locale };
  const channels = await userChannels(user, { onTheDay: true });
  const configured = providers();
  const results: TestResult[] = [];
  const t = dicts[user.locale];
  // The test email shows a real-looking reminder: the soonest birthday, or an example person.
  const today = todayIn(user.timezone);
  const people = await db.select().from(lovedOnes).where(eq(lovedOnes.userId, user.id));
  const sample = {
    id: 0, userId: user.id, name: t.reminder.emailSampleName, relationship: t.reminder.emailSampleRelationship,
    interests: t.reminder.emailSampleInterests, notes: "",
    birthMonth: 0, birthDay: 0, birthYear: null,
  } as unknown as LovedOne;
  const soon = new Date(Date.UTC(today.year, today.month - 1, today.day + 7));
  if (!people.length) {
    sample.birthMonth = soon.getUTCMonth() + 1;
    sample.birthDay = soon.getUTCDate();
    sample.birthYear = soon.getUTCFullYear() - 30;
  }
  const person = people.length
    ? people.map((p) => ({ p, b: nextBirthday(p, today) })).sort((a, b) => a.b.daysUntil - b.b.daysUntil)[0].p
    : sample;
  const preview = composeReminder(user, person, nextBirthday(person, today));
  const card = { ...preview.card, isTest: true };
  const url = people.length ? `${process.env.APP_URL ?? "http://localhost:3000"}/people/${person.id}` : undefined;
  for (const channel of channels) {
    try {
      await deliver(user, channel, {
        subject: t.reminder.testSubject,
        text: t.reminder.testText(user.name),
        spoken: t.reminder.testSpoken(user.name),
        card,
        url,
      });
      results.push({ channel, status: configured[channel] ? "sent" : "logged" });
    } catch (err) {
      results.push({ channel, status: "failed", error: err instanceof Error ? err.message : String(err) });
    }
  }
  return { results };
}
