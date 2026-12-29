// The rule the user asked for: a set of daily words waits until it is marked
// done, and the next set arrives the day AFTER that — never the same day,
// never lost by skipping days.

import assert from "node:assert/strict";
import { needsNewSet } from "../src/utils/dailySet.js";

let pass = 0;
const ok = (name, fn) => { fn(); pass++; console.log("  ok  " + name); };

console.log("\n-- daily word sets --");

ok("first ever visit generates a set", () => {
  assert.equal(needsNewSet(null, "2026-12-29"), true);
});

ok("an unfinished set is kept, same day", () => {
  assert.equal(needsNewSet({ forDate: "2026-12-29", completedOn: null }, "2026-12-29"), false);
});

ok("an unfinished set survives skipped days", () => {
  // Issued five days ago, never finished: still the current set.
  assert.equal(needsNewSet({ forDate: "2026-12-24", completedOn: null }, "2026-12-29"), false);
});

ok("finishing does not immediately unlock the next set", () => {
  assert.equal(needsNewSet({ forDate: "2026-12-29", completedOn: "2026-12-29" }, "2026-12-29"), false);
});

ok("the next set arrives the day after finishing", () => {
  assert.equal(needsNewSet({ forDate: "2026-12-29", completedOn: "2026-12-29" }, "2026-12-30"), true);
});

ok("an old set finished today still waits until tomorrow", () => {
  // Issued the 24th, only finished today — the next one is not due yet.
  assert.equal(needsNewSet({ forDate: "2026-12-24", completedOn: "2026-12-29" }, "2026-12-29"), false);
  assert.equal(needsNewSet({ forDate: "2026-12-24", completedOn: "2026-12-29" }, "2026-12-30"), true);
});

ok("a long gap after finishing yields exactly one new set", () => {
  assert.equal(needsNewSet({ forDate: "2026-12-01", completedOn: "2026-12-01" }, "2026-12-29"), true);
});

console.log(`\n${pass} checks passed\n`);
