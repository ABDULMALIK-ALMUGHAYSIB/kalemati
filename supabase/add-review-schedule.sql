-- Adds spaced-repetition scheduling to vocabulary_words.
--
-- NOTE: this file sat in the repo unapplied for months. The app read the
-- columns defensively (review_level ?? 0) so nothing looked broken, but any
-- write to them would have failed — which is why review scheduling never
-- actually worked. Applied on 2026-12-29.
--
-- review_level runs 0..5; see REVIEW_INTERVAL_DAYS in src/utils/srs.js.

alter table public.vocabulary_words
  add column if not exists review_level integer not null default 0,
  add column if not exists next_review_at timestamptz not null default now(),
  add column if not exists last_reviewed_at timestamptz;

alter table public.vocabulary_words
  drop constraint if exists vocabulary_words_review_level_check;

alter table public.vocabulary_words
  add constraint vocabulary_words_review_level_check
  check (review_level between 0 and 5);

create index if not exists vocabulary_words_next_review_idx
  on public.vocabulary_words (user_id, next_review_at);
