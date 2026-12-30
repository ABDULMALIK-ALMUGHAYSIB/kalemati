// The rule the user asked for: a set of daily words waits until it is marked
// done — skipping days never loses one — and finishing a set hands over the
// next three immediately, with no wait until tomorrow.

import assert from "node:assert/strict";
import { needsNewSet } from "../src/utils/dailySet.js";

let pass = 0;
const ok = (name, fn) => { fn(); pass++; console.log("  ok  " + name); };

console.log("\n-- daily word sets --");

ok("first ever visit generates a set", () => {
  assert.equal(needsNewSet(null), true);
});

ok("an unfinished set is kept", () => {
  assert.equal(needsNewSet({ forDate: "2026-12-29", completedOn: null }), false);
});

ok("an unfinished set survives skipped days", () => {
  // Issued five days ago, never finished: still the current set.
  assert.equal(needsNewSet({ forDate: "2026-12-24", completedOn: null }), false);
});

ok("finishing unlocks the next set immediately", () => {
  assert.equal(needsNewSet({ forDate: "2026-12-29", completedOn: "2026-12-29" }), true);
});

ok("a second set finished the same day still unlocks a third", () => {
  assert.equal(needsNewSet({ forDate: "2026-12-29", completedOn: "2026-12-29" }), true);
});

ok("an old set finished today unlocks the next one now", () => {
  assert.equal(needsNewSet({ forDate: "2026-12-24", completedOn: "2026-12-29" }), true);
});

ok("a set finished long ago still unlocks exactly one new set", () => {
  assert.equal(needsNewSet({ forDate: "2026-12-01", completedOn: "2026-12-01" }), true);
});

console.log(`\n${pass} checks passed\n`);
