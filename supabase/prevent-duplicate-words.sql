-- Stops duplicate words at the database instead of deleting rows on every load.
--
-- The app used to run a destructive cleanup sweep on each sign-in. A unique
-- index makes the duplicate impossible to insert in the first place, so the
-- sweep is no longer needed.

-- Collapse any existing duplicates first, keeping the newest row of each word.
delete from public.vocabulary_words w
using public.vocabulary_words keep
where w.user_id = keep.user_id
  and lower(btrim(w.english)) = lower(btrim(keep.english))
  and (
    w.date_added < keep.date_added
    or (w.date_added = keep.date_added and w.id < keep.id)
  );

create unique index if not exists vocabulary_words_user_english_key
  on public.vocabulary_words (user_id, lower(btrim(english)));
