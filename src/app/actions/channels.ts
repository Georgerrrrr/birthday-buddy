"use server";

import { randomBytes } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import * as z from "zod";
import { db } from "@/db";
import { pushSubscriptions, users } from "@/db/schema";
import { requireUser } from "@/lib/dal";
import { deliver, providers, userChannels, type Channel } from "@/lib/notify";

export async function startTelegramLink(): Promise<{ url?: string; error?: string }> {
  const user = await requireUser();
  const bot = process.env.TELEGRAM_BOT_USERNAME;
  if (!providers().telegram || !bot) return { error: "Telegram isn't set up on this server yet." };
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
  if (!parsed.success) return { error: "Invalid subscription." };
  const { endpoint, keys } = parsed.data;
  await db
    .insert(pushSubscriptions)
    .values({ userId: user.id, endpoint, p256dh: keys.p256dh, auth: keys.auth })
    .onConflictDoUpdate({
      target: pushSubscriptions.endpoint,
      set: { userId: user.id, p256dh: keys.p256dh, auth: keys.auth },
    });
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
  const user = await requireUser();
  const channels = await userChannels(user, { onTheDay: true });
  const configured = providers();
  const results: TestResult[] = [];
  for (const channel of channels) {
    try {
      await deliver(user, channel, {
        subject: "🎂 Test reminder from Birthday Buddy",
        text: `Hi ${user.name}! This is a test. Real reminders will look like this.`,
        spoken: `Hello ${user.name}, this is a test call from Birthday Buddy. Your reminders are working.`,
      });
      results.push({ channel, status: configured[channel] ? "sent" : "logged" });
    } catch (err) {
      results.push({ channel, status: "failed", error: err instanceof Error ? err.message : String(err) });
    }
  }
  return { results };
}
