// Picking the three words: the model does not reliably honour the
// two-general/one-work split, so the server selects the split itself.

import assert from "node:assert/strict";
import { hasWantedSplit, selectWithSplit } from "../api/daily-words.js";

let pass = 0;
const ok = (name, fn) => { fn(); pass++; console.log("  ok  " + name); };

const g = (n) => ({ english: `general-${n}`, scope: "general" });
const w = (n) => ({ english: `work-${n}`, scope: "work" });

console.log("\n-- daily word selection --");

ok("a correct set is recognised", () => {
  assert.equal(hasWantedSplit([g(1), g(2), w(1)]), true);
});

ok("two work words is not the wanted split", () => {
  assert.equal(hasWantedSplit([g(1), w(1), w(2)]), false);
});

ok("three general words is not the wanted split", () => {
  assert.equal(hasWantedSplit([g(1), g(2), g(3)]), false);
});

ok("a short set is not the wanted split", () => {
  assert.equal(hasWantedSplit([g(1), w(1)]), false);
});

ok("selection fixes a work-heavy pool", () => {
  // What the model actually returned once: two work words and one general.
  // A second attempt adds more, and selection takes the right three.
  const pool = [g(1), w(1), w(2), g(2), w(3)];
  const picked = selectWithSplit(pool);
  assert.equal(hasWantedSplit(picked), true);
  assert.deepEqual(picked.map((x) => x.english), ["general-1", "general-2", "work-1"]);
});

ok("selection keeps order within each scope", () => {
  const picked = selectWithSplit([g(1), g(2), g(3), w(1), w(2)]);
  assert.deepEqual(picked.map((x) => x.english), ["general-1", "general-2", "work-1"]);
});

ok("a pool that cannot make the split still returns three", () => {
  const picked = selectWithSplit([g(1), g(2), g(3)]);
  assert.equal(picked.length, 3);
});

ok("a pool smaller than three is returned whole", () => {
  assert.equal(selectWithSplit([g(1), w(1)]).length, 2);
  assert.equal(selectWithSplit([]).length, 0);
});

console.log(`\n${pass} checks passed\n`);
