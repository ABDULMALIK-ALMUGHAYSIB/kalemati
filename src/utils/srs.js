// Spaced repetition scheduling.
//
// A word sits at a review level from 0 to MAX_REVIEW_LEVEL. The level decides
// how many days pass before the word comes back. Answering "again" drops it to
// level 0 so it returns tomorrow; "good" moves it up one step; "easy" skips a
// step.

export const REVIEW_INTERVAL_DAYS = [1, 2, 4, 9, 21, 60];
export const MAX_REVIEW_LEVEL = REVIEW_INTERVAL_DAYS.length - 1;

export const GRADES = ["again", "good", "easy"];

const DAY_MS = 24 * 60 * 60 * 1000;

export function isDue(entry, now = new Date()) {
  if (!entry?.nextReviewAt) return true;
  return new Date(entry.nextReviewAt) <= now;
}

export function hasBeenReviewed(entry) {
  return Boolean(entry?.lastReviewedAt);
}

function clampLevel(level) {
  if (!Number.isFinite(level)) return 0;
  return Math.min(Math.max(Math.round(level), 0), MAX_REVIEW_LEVEL);
}

export function statusForLevel(level, reviewed = true) {
  if (!reviewed) return "New";
  const safeLevel = clampLevel(level);
  if (safeLevel >= 4) return "Mastered";
  return "Learning";
}

// Returns the patch to persist after grading a card.
export function scheduleNext(entry, grade, now = new Date()) {
  const currentLevel = clampLevel(entry?.reviewLevel ?? 0);

  let nextLevel;
  if (grade === "again") {
    nextLevel = 0;
  } else if (grade === "easy") {
    nextLevel = clampLevel(currentLevel + 2);
  } else {
    nextLevel = clampLevel(currentLevel + 1);
  }

  const days = REVIEW_INTERVAL_DAYS[nextLevel];
  const nextReviewAt = new Date(now.getTime() + days * DAY_MS);

  return {
    reviewLevel: nextLevel,
    nextReviewAt: nextReviewAt.toISOString(),
    lastReviewedAt: now.toISOString(),
    status: statusForLevel(nextLevel, true)
  };
}

// How solid a word is, 0 to 1 — used for the strength bar on a card.
export function reviewStrength(entry) {
  if (!hasBeenReviewed(entry)) return 0;
  return clampLevel(entry?.reviewLevel ?? 0) / MAX_REVIEW_LEVEL;
}

export function daysUntilReview(entry, now = new Date()) {
  if (!entry?.nextReviewAt) return 0;
  const diff = new Date(entry.nextReviewAt).getTime() - now.getTime();
  return Math.ceil(diff / DAY_MS);
}

/**
 * Splits due words into the ones already in rotation and the brand-new ones.
 * A session mixes both so a big backlog of new words never crowds out the
 * words that are actually fading.
 */
export function partitionDue(entries, now = new Date()) {
  const due = entries.filter((entry) => isDue(entry, now));
  return {
    returning: due.filter(hasBeenReviewed),
    fresh: due.filter((entry) => !hasBeenReviewed(entry))
  };
}
