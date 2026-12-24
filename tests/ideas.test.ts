import { test } from "node:test";
import assert from "node:assert/strict";
import { builtinIdeas } from "../src/lib/ideas-builtin";

test("matches interests and fills 5 gifts, 3 plans, 3 wishes", () => {
  const r = builtinIdeas({ name: "Mom", relationship: "Mother", interests: "gardening, cooking", notes: "", turning: 60 });
  assert.equal(r.gifts.length, 5);
  assert.equal(r.plan.length, 3);
  assert.equal(r.wishes.length, 3);
  assert.ok(r.gifts.some((g) => /garden|seed|botanical|cook|apron|cookbook/i.test(g.title)));
  assert.ok(r.plan.some((p) => p.title.includes("60th")));
  assert.ok(r.wishes[0].text.includes("Mom"));
});

test("works with no interests at all", () => {
  const r = builtinIdeas({ name: "Sam", relationship: "", interests: "", notes: "", turning: null });
  assert.equal(r.gifts.length, 5);
  assert.equal(r.plan.length, 3);
});

test("Bulgarian description gives Bulgarian wishes and matches topics", () => {
  const r = builtinIdeas({ name: "Мария", relationship: "майка", interests: "градина, книги", notes: "обича да чете", turning: 55 });
  assert.match(r.wishes[0].text, /Честит рожден ден, Мария/);
  assert.ok(r.gifts.some((g) => /градин|семена|ботаническа|книг|четец|книжарница/i.test(g.title)));
});
