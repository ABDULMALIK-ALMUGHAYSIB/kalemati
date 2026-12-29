-- Records every graded review card.
--
-- vocabulary_words.last_reviewed_at only keeps the most recent review, so
-- streaks and "words I keep missing" need their own history.

create table if not exists public.review_log (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  word_id uuid not null references public.vocabulary_words(id) on delete cascade,
  grade text not null check (grade in ('again', 'good', 'easy')),
  question_type text,
  reviewed_at timestamptz not null default now(),
  -- Local calendar day of the review (YYYY-MM-DD), written by the client so
  -- the streak matches the user's own midnight, not UTC.
  reviewed_on date not null
);

create index if not exists review_log_user_day_idx
  on public.review_log (user_id, reviewed_on desc);

create index if not exists review_log_user_word_idx
  on public.review_log (user_id, word_id);

alter table public.review_log enable row level security;

drop policy if exists "Users can read their own review log" on public.review_log;
create policy "Users can read their own review log"
on public.review_log
for select
to authenticated
using (auth.uid() = user_id);

drop policy if exists "Users can insert their own review log" on public.review_log;
create policy "Users can insert their own review log"
on public.review_log
for insert
to authenticated
with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own review log" on public.review_log;
create policy "Users can delete their own review log"
on public.review_log
for delete
to authenticated
using (auth.uid() = user_id);
