import { supabase } from "./supabaseClient";
import { todayKey } from "./utils/helpers";

const TABLE_NAME = "review_log";

export async function logReview({ userId, wordId, grade, questionType, reviewedOn = todayKey() }) {
  const { error } = await supabase.from(TABLE_NAME).insert({
    user_id: userId,
    word_id: wordId,
    grade,
    question_type: questionType || null,
    reviewed_on: reviewedOn
  });

  if (error) throw error;
}

export async function fetchReviewDays(limit = 400) {
  const { data, error } = await supabase
    .from(TABLE_NAME)
    .select("reviewed_on")
    .order("reviewed_on", { ascending: false })
    .limit(limit);

  if (error) throw error;
  return [...new Set((data || []).map((row) => row.reviewed_on))];
}

/**
 * Word ids the user keeps getting wrong, worst first — the raw material for a
 * story built out of the words that are actually not sticking.
 */
export async function fetchStruggleCounts() {
  const { data, error } = await supabase
    .from(TABLE_NAME)
    .select("word_id, grade")
    .eq("grade", "again");

  if (error) throw error;

  const counts = new Map();
  for (const row of data || []) {
    counts.set(row.word_id, (counts.get(row.word_id) || 0) + 1);
  }

  return counts;
}

export async function countReviewsOn(day = todayKey()) {
  const { count, error } = await supabase
    .from(TABLE_NAME)
    .select("id", { count: "exact", head: true })
    .eq("reviewed_on", day);

  if (error) throw error;
  return count || 0;
}
