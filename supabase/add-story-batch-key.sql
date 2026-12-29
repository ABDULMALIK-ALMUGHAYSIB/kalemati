-- Ties a story to the actual words it was written from.
--
-- batch_index is a position in a date-sorted list, so deleting one word shifts
-- every later boundary and a saved story ends up labelled with words it was
-- never about. batch_key is derived from the word ids themselves and does not
-- move.

alter table public.word_stories
  add column if not exists batch_key text;

-- Backfill from the word ids already stored on each story.
update public.word_stories
set batch_key = sub.computed_key
from (
  select
    s.id,
    (
      select string_agg(value, ',' order by value)
      from jsonb_array_elements_text(
        (select jsonb_agg(elem -> 'id') from jsonb_array_elements(s.words) as elem)
      ) as value
    ) as computed_key
  from public.word_stories s
) as sub
where public.word_stories.id = sub.id
  and public.word_stories.batch_key is null
  and sub.computed_key is not null;

create index if not exists word_stories_user_batch_key_idx
  on public.word_stories (user_id, batch_key);
