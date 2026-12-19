import "server-only";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { lovedOnes, reminderLog, users, type LovedOne, type User } from "@/db/schema";
import {
  formatDate,
  hourIn,
  nextBirthday,
  parseReminderDays,
  todayIn,
  type UpcomingBirthday,
} from "./birthdays";
import { send, type Channel } from "./notify";

/** Reminders go out from this local hour onwards, so nobody is called at midnight. */
const SEND_FROM_HOUR = 9;

export function composeReminder(user: Pick<User, "name">, person: LovedOne, b: UpcomingBirthday) {
  const turning = b.turning ? `, turning ${b.turning}` : "";
  const when =
    b.daysUntil === 0 ? "today" : b.daysUntil === 1 ? "tomorrow" : `in ${b.daysUntil} days`;
  const subject =
    b.daysUntil === 0
      ? `🎉 It's ${person.name}'s birthday today!`
      : `🎂 ${person.name}'s birthday is ${when}`;
  const nudge =
    b.daysUntil === 0
      ? "Don't forget to call or send a message today."
      : b.daysUntil <= 2
        ? "Still need a gift? Open Birthday Buddy for quick ideas."
        : "Plenty of time to plan something special. Open Birthday Buddy for gift and plan ideas.";
  const text = `Hi ${user.name}! ${person.name}'s birthday is ${when}${turning}. ${nudge}`;
  const spoken =
    `Hello ${user.name}, this is Birthday Buddy. ` +
    `A reminder that it is ${person.name}'s birthday ${when}${turning}. ` +
    (b.daysUntil === 0 ? "Give them a call and make their day special!" : "Have a lovely day!");
  return { subject, text, spoken };
}

export type RunResult = { sent: number; failed: number; skipped: number };

export async function runReminders(now: Date = new Date()): Promise<RunResult> {
  const result: RunResult = { sent: 0, failed: 0, skipped: 0 };
  const allUsers = await db.select().from(users);

  for (const user of allUsers) {
    if (hourIn(user.timezone, now) < SEND_FROM_HOUR) continue;
    const today = todayIn(user.timezone, now);
    const days = parseReminderDays(user.reminderDays);
    const people = await db.select().from(lovedOnes).where(eq(lovedOnes.userId, user.id));

    for (const person of people) {
      const b = nextBirthday(person, today);
      if (!days.includes(b.daysUntil)) continue;

      const targets: [Channel, string][] = [];
      if (user.notifyEmail) targets.push(["email", user.email]);
      if (user.notifySms && user.phone) targets.push(["sms", user.phone]);
      if (user.notifyCall && user.phone && b.daysUntil === 0) targets.push(["call", user.phone]);

      const msg = composeReminder(user, person, b);
      for (const [channel, to] of targets) {
        const key = {
          lovedOneId: person.id,
          birthdayDate: formatDate(b.date),
          daysBefore: b.daysUntil,
          channel,
        };
        // Claim the reminder first so parallel runs can't double-send.
        const claimed = await db
          .insert(reminderLog)
          .values(key)
          .onConflictDoNothing()
          .returning({ id: reminderLog.id });
        if (claimed.length === 0) {
          result.skipped++;
          continue;
        }
        try {
          await send(channel, to, msg);
          result.sent++;
        } catch (err) {
          console.error(`Reminder ${channel} for loved one ${person.id} failed`, err);
          // Release the claim so the next run retries.
          await db.delete(reminderLog).where(and(eq(reminderLog.id, claimed[0].id)));
          result.failed++;
        }
      }
    }
  }
  return result;
}
