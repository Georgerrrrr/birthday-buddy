import { test } from "node:test";
import assert from "node:assert/strict";
import { applyMove, winnerMark, isFull, winningLine } from "../src/lib/tictactoe";

test("moves are validated", () => {
  assert.equal(applyMove("---------", 4, "x"), "----x----");
  assert.equal(applyMove("----x----", 4, "o"), null);
  assert.equal(applyMove("---------", 9, "o"), null);
  assert.equal(applyMove("---------", -1, "o"), null);
  assert.equal(applyMove("---------", 1.5, "o"), null);
});

test("winner, line and draw", () => {
  assert.equal(winnerMark("xxx------"), "x");
  assert.equal(winnerMark("o--o--o--"), "o");
  assert.equal(winnerMark("x---x---x"), "x");
  assert.equal(winnerMark("xoxxoxoxo"), null);
  assert.deepEqual(winningLine("--o-o-o--"), [2, 4, 6]);
  assert.equal(isFull("xoxxoxoxo"), true);
  assert.equal(isFull("xoxxoxox-"), false);
});
