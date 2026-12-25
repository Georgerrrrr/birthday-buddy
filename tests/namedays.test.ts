import assert from "node:assert/strict";
import test from "node:test";
import { nextNameDay, normalizeName, orthodoxEaster } from "../src/lib/namedays";

test("Orthodox Easter dates", () => {
  assert.deepEqual(orthodoxEaster(2025), { year: 2025, month: 4, day: 20 });
  assert.deepEqual(orthodoxEaster(2026), { year: 2026, month: 4, day: 12 });
  assert.deepEqual(orthodoxEaster(2027), { year: 2027, month: 5, day: 2 });
});

test("Latin spelling maps to Cyrillic", () => {
  assert.equal(normalizeName("Georgi"), "георги");
  assert.equal(normalizeName("Hristo"), "христо");
  assert.equal(normalizeName("Мария Петрова"), "мария");
});

test("fixed and movable name days", () => {
  const today = { year: 2026, month: 12, day: 22 };
  assert.deepEqual(nextNameDay("Георги", today)?.date, { year: 2027, month: 5, day: 6 });
  assert.deepEqual(nextNameDay("Nikolay", { year: 2026, month: 12, day: 6 })?.daysUntil, 0);
  // Todorovden 2025 was 8 March, Lazarus Saturday 12 April, Palm Sunday 13 April.
  const t = { year: 2025, month: 1, day: 1 };
  assert.deepEqual(nextNameDay("Тодор", t)?.date, { year: 2025, month: 3, day: 8 });
  assert.deepEqual(nextNameDay("Лазар", t)?.date, { year: 2025, month: 4, day: 12 });
  assert.deepEqual(nextNameDay("Цветан", t)?.date, { year: 2025, month: 4, day: 13 });
  assert.equal(nextNameDay("Zzz", t), null);
});

test("2026 movable days match the published calendar", () => {
  const t = { year: 2026, month: 1, day: 1 };
  assert.deepEqual(nextNameDay("Тодор", t)?.date, { year: 2026, month: 2, day: 28 });
  assert.deepEqual(nextNameDay("Лазар", t)?.date, { year: 2026, month: 4, day: 4 });
  assert.deepEqual(nextNameDay("Спас", t)?.date, { year: 2026, month: 5, day: 21 });
  assert.deepEqual(nextNameDay("Живка", t)?.date, { year: 2026, month: 4, day: 17 });
});
