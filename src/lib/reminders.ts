
import { and, eq } from "drizzle-orm";
import { builtinIdeas } from "./ideas-builtin";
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
import { deliver, userChannels } from "./notify";
import { dicts } from "./i18n/dict";
import { nextNameDay } from "./namedays";

/** Reminders go out from this local hour onwards, so nobody is called at midnight. */
const SEND_FROM_HOUR = Number(process.env.REMINDER_HOUR ?? 9);

export function composeReminder(user: Pick<User, "name" | "locale">, person: LovedOne, b: UpcomingBirthday) {
  const r = dicts[user.locale].reminder;
  const when = r.when(b.daysUntil);
  const turning = b.turning ? r.turning(b.turning) : "";
  const subject = b.daysUntil === 0 ? r.subjectToday(person.name) : r.subject(person.name, when);
  const nudge = b.daysUntil === 0 ? r.nudgeToday : b.daysUntil <= 2 ? r.nudgeSoon : r.nudgeLater;
  const ideas = builtinIdeas(
    { name: person.name, relationship: person.relationship ?? "", interests: person.interests ?? "", notes: person.notes ?? "", turning: b.turning },
    user.locale,
  );
  return {
    subject,
    card: {
      name: person.name,
      relationship: person.relationship,
      plan: ideas.plan[0] ?? null,
      date: b.date,
      daysUntil: b.daysUntil,
      turning: b.turning,
      gifts: ideas.gifts.slice(0, 3),
      wish: ideas.wishes[0]?.text ?? null,
    },
    text: r.text(user.name, person.name, when, turning, nudge),
    spoken: r.spoken(user.name, person.name, when, turning, b.daysUntil === 0),
  };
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
      const personDays = person.remindDays ? parseReminderDays(person.remindDays) : days;
      await sendNameDay(user, person, today, personDays, b.date, result);
      if (!personDays.includes(b.daysUntil)) continue;

      const channels = await userChannels(user, { onTheDay: b.daysUntil === 0 });

      const msg = composeReminder(user, person, b);
      for (const channel of channels) {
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
          await deliver(user, channel, { ...msg, url: `${process.env.APP_URL ?? "http://localhost:3000"}/people/${person.id}` });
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

/**
 * Name day reminders: the day before and on the day itself (when those are among the
 * person's reminder days). Logged with daysBefore + 1000 so they never clash with birthday rows.
 */
async function sendNameDay(
  user: User,
  person: LovedOne,
  today: ReturnType<typeof todayIn>,
  personDays: number[],
  birthday: UpcomingBirthday["date"],
  result: RunResult,
) {
  const nd = nextNameDay(person.name, today);
  if (!nd || nd.daysUntil > 1 || !personDays.includes(nd.daysUntil)) return;
  if (formatDate(nd.date) === formatDate(birthday)) return; // already covered by the birthday reminder
  const r = dicts[user.locale].reminder;
  const when = r.when(nd.daysUntil);
  const msg = {
    subject: r.ndSubject(person.name, when),
    text: r.ndText(user.name, person.name, nd.title, when),
    spoken: r.ndSpoken(user.name, person.name, when),
    url: `${process.env.APP_URL ?? "http://localhost:3000"}/people/${person.id}`,
  };
  const channels = (await userChannels(user, { onTheDay: false })).filter((c) => c !== "sms" && c !== "call");
  for (const channel of channels) {
    const key = { lovedOneId: person.id, birthdayDate: formatDate(nd.date), daysBefore: nd.daysUntil + 1000, channel };
    const claimed = await db.insert(reminderLog).values(key).onConflictDoNothing().returning({ id: reminderLog.id });
    if (claimed.length === 0) { result.skipped++; continue; }
    try {
      await deliver(user, channel, msg);
      result.sent++;
    } catch (err) {
      console.error(`Name day ${channel} for loved one ${person.id} failed`, err);
      await db.delete(reminderLog).where(eq(reminderLog.id, claimed[0].id));
      result.failed++;
    }
  }
}
