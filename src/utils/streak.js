import { daysBetweenKeys, todayKey } from "./helpers";

/**
 * Consecutive days ending today (or yesterday — the streak survives until the
 * day is actually over) that have at least one graded card.
 */
export function streakFromDays(days, today = todayKey()) {
  if (!days.length) return 0;

  const sorted = [...days].sort().reverse();

  if (daysBetweenKeys(today, sorted[0]) > 1) return 0;

  let streak = 1;
  for (let i = 1; i < sorted.length; i += 1) {
    if (daysBetweenKeys(sorted[i - 1], sorted[i]) !== 1) break;
    streak += 1;
  }

  return streak;
}

export function reviewedToday(days, today = todayKey()) {
  return days.includes(today);
}
