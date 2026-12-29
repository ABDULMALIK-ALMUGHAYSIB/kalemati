import { supabase } from "./supabaseClient";

const TABLE_NAME = "lesson_progress";

export async function fetchCompletedLessonIds() {
  const { data, error } = await supabase.from(TABLE_NAME).select("lesson_id");
  if (error) throw error;
  return (data || []).map((row) => row.lesson_id);
}

export async function markLessonComplete(lessonId, userId) {
  const { error } = await supabase
    .from(TABLE_NAME)
    .upsert({ user_id: userId, lesson_id: lessonId }, { onConflict: "user_id,lesson_id" });
  if (error) throw error;
}

// Scoped to the user explicitly. RLS already blocks other rows, but a delete
// filtered only by lesson_id reads as "every user's progress for this lesson"
// and must not depend on a single layer of protection.
export async function markLessonIncomplete(lessonId, userId) {
  if (!userId) throw new Error("Please sign in again.");

  const { error } = await supabase
    .from(TABLE_NAME)
    .delete()
    .eq("user_id", userId)
    .eq("lesson_id", lessonId);

  if (error) throw error;
}
