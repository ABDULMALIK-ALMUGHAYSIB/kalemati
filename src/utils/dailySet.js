import { todayKey } from "./helpers";

/**
 * Decides whether to issue a new set of daily words.
 *
 * A set waits until the user marks it done, however many days that takes, so
 * skipping a day never loses one. Finishing a set does not unlock the next
 * straight away — that arrives the following day.
 */
export function needsNewSet(latest, today = todayKey()) {
  if (!latest) return true;
  if (!latest.completedOn) return false;
  return latest.completedOn < today;
}
