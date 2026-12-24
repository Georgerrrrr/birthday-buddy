// Pure date helpers for birthdays. Dates are handled as plain
// calendar days (year, month, day) so time zones can't shift them.

export type CalendarDate = { year: number; month: number; day: number };

function isLeapYear(year: number) {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

/** Feb 29 birthdays are celebrated on Feb 28 in non-leap years. */
export function birthdayInYear(month: number, day: number, year: number): CalendarDate {
  if (month === 2 && day === 29 && !isLeapYear(year)) {
    return { year, month: 2, day: 28 };
  }
  return { year, month, day };
}

function toUTC(d: CalendarDate) {
  return Date.UTC(d.year, d.month - 1, d.day);
}

export function daysBetween(from: CalendarDate, to: CalendarDate) {
  return Math.round((toUTC(to) - toUTC(from)) / 86_400_000);
}

export function formatDate(d: CalendarDate) {
  return `${d.year}-${String(d.month).padStart(2, "0")}-${String(d.day).padStart(2, "0")}`;
}

/** Today's calendar date in the given IANA time zone. */
export function todayIn(timeZone: string, now: Date = new Date()): CalendarDate {
  let tz = timeZone;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
  } catch {
    tz = "UTC";
  }
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: tz,
    year: "numeric",
    month: "numeric",
    day: "numeric",
  }).formatToParts(now);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  return { year: get("year"), month: get("month"), day: get("day") };
}

export type UpcomingBirthday = {
  date: CalendarDate;
  daysUntil: number;
  /** Age they turn on that date, if the birth year is known. */
  turning: number | null;
};

export function nextBirthday(
  person: { birthMonth: number; birthDay: number; birthYear: number | null },
  today: CalendarDate,
): UpcomingBirthday {
  let date = birthdayInYear(person.birthMonth, person.birthDay, today.year);
  if (daysBetween(today, date) < 0) {
    date = birthdayInYear(person.birthMonth, person.birthDay, today.year + 1);
  }
  return {
    date,
    daysUntil: daysBetween(today, date),
    turning: person.birthYear ? date.year - person.birthYear : null,
  };
}

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export function monthName(month: number) {
  return MONTHS[month - 1];
}

export function describeDaysUntil(days: number) {
  if (days === 0) return "Today!";
  if (days === 1) return "Tomorrow";
  return `In ${days} days`;
}

export function parseReminderDays(value: string): number[] {
  return [...new Set(
    value
      .split(",")
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isInteger(n) && n >= 0 && n <= 60),
  )].sort((a, b) => b - a);
}

/** Current hour (0-23) in the given IANA time zone. */
export function hourIn(timeZone: string, now: Date = new Date()): number {
  try {
    return Number(
      new Intl.DateTimeFormat("en-US", { timeZone, hour: "numeric", hourCycle: "h23" }).format(now),
    );
  } catch {
    return now.getUTCHours();
  }
}
