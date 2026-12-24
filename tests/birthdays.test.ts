import { test } from "node:test";
import assert from "node:assert/strict";
import {
  nextBirthday,
  parseReminderDays,
  todayIn,
} from "../src/lib/birthdays";

const p = (birthMonth: number, birthDay: number, birthYear: number | null = null) => ({
  birthMonth,
  birthDay,
  birthYear,
});

test("birthday later this year", () => {
  const r = nextBirthday(p(12, 25, 1990), { year: 2026, month: 12, day: 19 });
  assert.equal(r.daysUntil, 6);
  assert.equal(r.turning, 36);
});

test("birthday today is 0 days away", () => {
  const r = nextBirthday(p(12, 19), { year: 2026, month: 12, day: 19 });
  assert.equal(r.daysUntil, 0);
});

test("birthday already passed rolls to next year", () => {
  const r = nextBirthday(p(1, 2, 2000), { year: 2026, month: 12, day: 19 });
  assert.deepEqual(r.date, { year: 2027, month: 1, day: 2 });
  assert.equal(r.daysUntil, 14);
  assert.equal(r.turning, 27);
});

test("Feb 29 falls on Feb 28 in non-leap years", () => {
  const r = nextBirthday(p(2, 29), { year: 2027, month: 1, day: 1 });
  assert.deepEqual(r.date, { year: 2027, month: 2, day: 28 });
  const leap = nextBirthday(p(2, 29), { year: 2028, month: 1, day: 1 });
  assert.deepEqual(leap.date, { year: 2028, month: 2, day: 29 });
});

test("todayIn respects time zones", () => {
  const now = new Date("2026-12-19T23:30:00Z");
  assert.deepEqual(todayIn("UTC", now), { year: 2026, month: 12, day: 19 });
  assert.deepEqual(todayIn("Europe/Sofia", now), { year: 2026, month: 12, day: 20 });
  assert.deepEqual(todayIn("Not/AZone", now), { year: 2026, month: 12, day: 19 });
});

test("parseReminderDays cleans input", () => {
  assert.deepEqual(parseReminderDays("1, 7,0,7,abc,-2,100"), [7, 1, 0]);
});
