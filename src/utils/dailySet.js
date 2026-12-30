/**
 * Decides whether to issue a new set of daily words.
 *
 * A set waits until the user marks it done, however many days that takes, so
 * skipping days never loses one. Finishing a set unlocks the next straight
 * away — there is no wait until tomorrow.
 */
export function needsNewSet(latest) {
  if (!latest) return true;
  return Boolean(latest.completedOn);
}
