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

export async function markLessonIncomplete(lessonId) {
  const { error } = await supabase.from(TABLE_NAME).delete().eq("lesson_id", lessonId);
  if (error) throw error;
}
