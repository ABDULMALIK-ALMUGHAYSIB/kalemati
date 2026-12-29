-- The three new words delivered each day.
--
-- Stored per calendar day so the same three words stay put all day, reopening
-- the app costs nothing, and the history doubles as the exclusion list that
-- stops a word being suggested twice.

create table if not exists public.daily_words (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  -- Local calendar day, written by the client so "today" matches the user's
  -- own midnight rather than UTC.
  for_date date not null,
  words jsonb not null,
  created_at timestamptz not null default now(),
  unique (user_id, for_date)
);

create index if not exists daily_words_user_date_idx
  on public.daily_words (user_id, for_date desc);

alter table public.daily_words enable row level security;

drop policy if exists "Users can read their own daily words" on public.daily_words;
create policy "Users can read their own daily words"
on public.daily_words
for select
to authenticated
using (auth.uid() = user_id);

drop policy if exists "Users can insert their own daily words" on public.daily_words;
create policy "Users can insert their own daily words"
on public.daily_words
for insert
to authenticated
with check (auth.uid() = user_id);

drop policy if exists "Users can update their own daily words" on public.daily_words;
create policy "Users can update their own daily words"
on public.daily_words
for update
to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);
