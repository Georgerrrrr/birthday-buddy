
import { and, eq, inArray } from "drizzle-orm";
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
import { seenDicts } from "./i18n/seen";
import { isSeen, seenKey, seenToken } from "./seen";

/**
 * Repeat reminders: for the day before and the birthday itself, if the person has not pressed
 * "Seen", we remind again later the same day (user's local time), then stop. Free channels only.
 * Only the latest round that is due is sent, so a late server never sends two at once.
 */
export const REPEAT_ROUNDS = [
  { hour: 13, channels: ["push", "telegram"] },
  { hour: 17, channels: ["email", "push", "telegram"] },
  { hour: 20, channels: ["push", "telegram"] },
] as const;
const REPEAT_DAYS = [0, 1];
const REPEAT_LAST_HOUR = 22;
/** At least this long between the first reminder and a repeat, and between two repeats (a late start never bunches them). */
const REPEAT_MIN_GAP_MS = 3 * 60 * 60 * 1000;

/** Which repeat round (1-based) is due at this local hour, or 0 for none. */
export function repeatRoundFor(hour: number): number {
  if (hour >= REPEAT_LAST_HOUR) return 0;
  let round = 0;
  REPEAT_ROUNDS.forEach((r, i) => {
    if (hour >= r.hour) round = i + 1;
  });
  return round;
}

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
      await sendRepeat(user, person, b, hourIn(user.timezone, now), now, result);

      const channels = await userChannels(user, { onTheDay: b.daysUntil === 0 });
      const seenUrl = `${process.env.APP_URL ?? "http://localhost:3000"}/seen/${seenToken(person.id, seenKey(formatDate(b.date), b.daysUntil))}`;

      const msg = { ...composeReminder(user, person, b), seenUrl };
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

/** The "you have not pressed Seen yet" reminders. */
async function sendRepeat(user: User, person: LovedOne, b: UpcomingBirthday, hour: number, now: Date, result: RunResult) {
  const round = repeatRoundFor(hour);
  if (!round || !REPEAT_DAYS.includes(b.daysUntil)) return;
  const date = formatDate(b.date);
  // Only repeat what we really sent: the first reminder of the day must have gone out.
  const earlier = await db
    .select({ sentAt: reminderLog.sentAt, daysBefore: reminderLog.daysBefore })
    .from(reminderLog)
    .where(
      and(
        eq(reminderLog.lovedOneId, person.id),
        eq(reminderLog.birthdayDate, date),
        inArray(reminderLog.daysBefore, [b.daysUntil, ...REPEAT_ROUNDS.map((_, i) => b.daysUntil + 100 * (i + 1))]),
      ),
    );
  if (!earlier.length || (await isSeen(person.id, seenKey(date, b.daysUntil)))) return;
  // Only one repeat at a time, with a gap: nothing within 3 h of the last message sent for this birthday.
  const last = Math.max(...earlier.map((e) => (e.sentAt ? e.sentAt.getTime() : 0)));
  if (now.getTime() - last < REPEAT_MIN_GAP_MS) return;

  const t = seenDicts[user.locale];
  const allowed: readonly string[] = REPEAT_ROUNDS[round - 1].channels;
  const channels = (await userChannels(user, { onTheDay: false })).filter((c) => allowed.includes(c));
  const url = `${process.env.APP_URL ?? "http://localhost:3000"}/people/${person.id}`;
  const msg = {
    subject: t.repeatSubject(person.name, b.daysUntil),
    text: t.repeatText(user.name, person.name, b.daysUntil),
    spoken: "",
    url,
    seenUrl: `${process.env.APP_URL ?? "http://localhost:3000"}/seen/${seenToken(person.id, seenKey(date, b.daysUntil))}`,
    repeat: true,
  };
  for (const channel of channels) {
    const key = { lovedOneId: person.id, birthdayDate: date, daysBefore: b.daysUntil + 100 * round, channel };
    const claimed = await db.insert(reminderLog).values(key).onConflictDoNothing().returning({ id: reminderLog.id });
    if (claimed.length === 0) { result.skipped++; continue; }
    try {
      await deliver(user, channel, msg);
      result.sent++;
    } catch (err) {
      console.error(`Repeat ${channel} for loved one ${person.id} failed`, err);
      await db.delete(reminderLog).where(eq(reminderLog.id, claimed[0].id));
      result.failed++;
    }
  }
}
