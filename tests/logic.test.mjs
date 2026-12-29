// Logic tests for the parts of the app that are pure functions: review
// scheduling, word matching, streaks and date handling.
//
// Run with `npm test`. The runner bundles this file with esbuild first,
// because the app imports modules without file extensions (Vite resolves
// those; bare Node does not).

import assert from "node:assert/strict";
import { scheduleNext, statusForLevel, isDue, partitionDue, MAX_REVIEW_LEVEL } from "../src/utils/srs.js";
import { findWordSpan, answerMatches, matchesTargetWord } from "../src/utils/wordMatch.js";
import { streakFromDays, reviewedToday } from "../src/utils/streak.js";
import { todayKey, daysBetweenKeys, shuffle } from "../src/utils/helpers.js";

let pass = 0;
const ok = (name, fn) => { fn(); pass++; console.log("  ok  " + name); };

console.log("\n-- srs --");
const now = new Date("2026-12-29T10:00:00Z");
const fresh = { reviewLevel: 0, lastReviewedAt: null, nextReviewAt: null };

ok("good from new -> level 1, +2 days", () => {
  const p = scheduleNext(fresh, "good", now);
  assert.equal(p.reviewLevel, 1);
  assert.equal(new Date(p.nextReviewAt).toISOString(), "2026-12-31T10:00:00.000Z");
  assert.equal(p.status, "Learning");
});

ok("easy skips a level", () => {
  assert.equal(scheduleNext(fresh, "easy", now).reviewLevel, 2);
});

ok("again resets to 0 and returns tomorrow", () => {
  const p = scheduleNext({ reviewLevel: 5 }, "again", now);
  assert.equal(p.reviewLevel, 0);
  assert.equal(new Date(p.nextReviewAt).toISOString(), "2026-12-30T10:00:00.000Z");
});

ok("level caps at max and reaches Mastered", () => {
  const p = scheduleNext({ reviewLevel: MAX_REVIEW_LEVEL }, "easy", now);
  assert.equal(p.reviewLevel, MAX_REVIEW_LEVEL);
  assert.equal(p.status, "Mastered");
});

ok("a scheduled word is no longer due", () => {
  const p = scheduleNext(fresh, "good", now);
  assert.equal(isDue({ ...fresh, ...p }, now), false);
  assert.equal(isDue({ ...fresh, ...p }, new Date("2027-01-05")), true);
});

ok("partitionDue splits new from returning", () => {
  const r = partitionDue([
    { id: "a", nextReviewAt: null, lastReviewedAt: null },
    { id: "b", nextReviewAt: "2020-01-01", lastReviewedAt: "2020-01-01" },
    { id: "c", nextReviewAt: "2099-01-01", lastReviewedAt: "2020-01-01" }
  ], now);
  assert.deepEqual(r.fresh.map(e => e.id), ["a"]);
  assert.deepEqual(r.returning.map(e => e.id), ["b"]);
});

console.log("\n-- word matching / cloze --");
ok("finds inflected phrase in a sentence", () => {
  const span = findWordSpan("I followed up with the vendor yesterday.", "follow up");
  assert.equal(span.text, "followed up");
});
ok("finds a plain word", () => {
  assert.equal(findWordSpan("Sales increased significantly.", "significantly").text, "significantly");
});
ok("returns null when absent", () => {
  assert.equal(findWordSpan("Totally unrelated sentence.", "grooming"), null);
});
ok("does not match a mere substring word", () => {
  assert.equal(findWordSpan("He is a grand person.", "and"), null);
  assert.equal(findWordSpan("Please update the ticket.", "up"), null);
  assert.equal(findWordSpan("An interview is scheduled.", "in"), null);
});
ok("still matches real inflections", () => {
  assert.equal(findWordSpan("He is running late.", "run").text, "running");
  assert.equal(findWordSpan("She is taking notes.", "take").text, "taking");
  assert.equal(findWordSpan("They escalated the issue.", "escalate").text, "escalated");
});
ok("typed answer tolerates inflection and case", () => {
  assert.equal(answerMatches("  Followed Up ", "follow up"), true);
  assert.equal(answerMatches("follow", "follow up"), false);
  assert.equal(answerMatches("", "follow up"), false);
});
ok("story highlighter still matches", () => {
  assert.equal(matchesTargetWord("followed up", "follow up"), true);
  assert.equal(matchesTargetWord("deadline", "follow up"), false);
});

console.log("\n-- streak --");
ok("consecutive days count", () => {
  assert.equal(streakFromDays(["2026-12-29","2026-12-28","2026-12-27"], "2026-12-29"), 3);
});
ok("yesterday still keeps the streak alive", () => {
  assert.equal(streakFromDays(["2026-12-28","2026-12-27"], "2026-12-29"), 2);
});
ok("a two-day gap breaks it", () => {
  assert.equal(streakFromDays(["2026-12-26","2026-12-25"], "2026-12-29"), 0);
});
ok("gap inside history stops the count", () => {
  assert.equal(streakFromDays(["2026-12-29","2026-12-27","2026-12-26"], "2026-12-29"), 1);
});
ok("no history -> 0", () => assert.equal(streakFromDays([], "2026-12-29"), 0));
ok("reviewedToday", () => {
  assert.equal(reviewedToday(["2026-12-29"], "2026-12-29"), true);
  assert.equal(reviewedToday(["2026-12-28"], "2026-12-29"), false);
});

console.log("\n-- dates --");
ok("todayKey uses the local day, not UTC", () => {
  // 01:30 local on the 29th. toISOString() would report the 28th at UTC+3.
  const late = new Date(2026, 11, 29, 1, 30, 0);
  assert.equal(todayKey(late), "2026-12-29");
});
ok("daysBetweenKeys", () => {
  assert.equal(daysBetweenKeys("2026-12-29", "2026-12-28"), 1);
  assert.equal(daysBetweenKeys("2027-01-01", "2026-12-29"), 3);
});

console.log("\n-- shuffle fairness --");
ok("first element does not stay put", () => {
  const counts = new Array(4).fill(0);
  for (let i = 0; i < 20000; i++) counts[shuffle([0,1,2,3]).indexOf(0)]++;
  const min = Math.min(...counts), max = Math.max(...counts);
  assert.ok(max - min < 800, `uneven distribution: ${counts}`);
});

console.log(`\n${pass} checks passed\n`);
