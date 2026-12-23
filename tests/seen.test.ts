import { test } from "node:test";
import assert from "node:assert/strict";

process.env.SESSION_SECRET = "test-secret";

test("seen token round trip and tamper check", async () => {
  const { seenToken, parseSeenToken, seenKey } = await import("../src/lib/seen");
  const t = seenToken(7, seenKey("2026-12-25", 0));
  assert.deepEqual(parseSeenToken(t), { lovedOneId: 7, birthdayDate: "2026-12-25:0" });
  assert.equal(parseSeenToken(t.slice(0, -2) + "xx"), null);
  assert.equal(parseSeenToken("garbage"), null);
});

test("repeat rounds follow the local hour", async () => {
  const { repeatRoundFor } = await import("../src/lib/reminders");
  assert.equal(repeatRoundFor(9), 0);
  assert.equal(repeatRoundFor(12), 0);
  assert.equal(repeatRoundFor(13), 1);
  assert.equal(repeatRoundFor(16), 1);
  assert.equal(repeatRoundFor(17), 2);
  assert.equal(repeatRoundFor(20), 3);
  assert.equal(repeatRoundFor(22), 0);
});
