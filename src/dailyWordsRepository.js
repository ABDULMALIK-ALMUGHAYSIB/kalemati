import { supabase } from "./supabaseClient";
import { todayKey } from "./utils/helpers";

const TABLE_NAME = "daily_words";

function fromRow(row) {
  return {
    id: row.id,
    forDate: row.for_date,
    words: row.words || [],
    completedOn: row.completed_on || null,
    completedAt: row.completed_at || null,
    createdAt: row.created_at
  };
}

/**
 * The newest set of words, finished or not. Ordered by creation rather than
 * for_date because finishing a set issues the next one immediately, so several
 * sets can share a calendar day.
 */
export async function fetchLatestDailySet() {
  const { data, error } = await supabase
    .from(TABLE_NAME)
    .select("*")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) throw error;
  return data ? fromRow(data) : null;
}

export async function countSetsCompletedOn(day) {
  const { count, error } = await supabase
    .from(TABLE_NAME)
    .select("id", { count: "exact", head: true })
    .eq("completed_on", day);

  if (error) throw error;
  return count || 0;
}

export async function saveDailyWords({ userId, forDate = todayKey(), words }) {
  const { data, error } = await supabase
    .from(TABLE_NAME)
    .insert({ user_id: userId, for_date: forDate, words })
    .select()
    .single();

  if (error) throw error;
  return fromRow(data);
}

export async function markSetDone(id, today = todayKey()) {
  const { data, error } = await supabase
    .from(TABLE_NAME)
    .update({ completed_on: today, completed_at: new Date().toISOString() })
    .eq("id", id)
    .select()
    .single();

  if (error) throw error;
  return fromRow(data);
}

/**
 * Every word suggested before, so a new set can avoid them even when the user
 * never saved them to their vocabulary.
 */
export async function fetchSuggestedWords(limit = 120) {
  const { data, error } = await supabase
    .from(TABLE_NAME)
    .select("words")
    .order("for_date", { ascending: false })
    .limit(limit);

  if (error) throw error;

  return (data || []).flatMap((row) =>
    (row.words || []).map((word) => word.english).filter(Boolean)
  );
}

export async function updateDailyWords(id, words) {
  const { data, error } = await supabase
    .from(TABLE_NAME)
    .update({ words })
    .eq("id", id)
    .select()
    .single();

  if (error) throw error;
  return fromRow(data);
}
