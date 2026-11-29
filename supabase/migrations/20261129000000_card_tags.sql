-- Free-form tags on cards, like "Vintage" or "For trade". The app tidies
-- them before saving (src/lib/tags.ts); these checks refuse anything else:
-- at most 20 tags, each 1 to 30 characters with no leading or trailing
-- spaces, no runs of spaces and no control characters, and the same tag
-- (ignoring case) only once.
--
-- Tags live on the card row, so the "Own cards" policy already limits them to
-- the signed-in user's cards.

create or replace function public.card_tags_valid(tags text[])
returns boolean
language sql
immutable
as $$
  select coalesce(cardinality(tags), 0) <= 20
     and array_position(tags, null) is null
     and not exists (
       select 1 from unnest(tags) as t
        where length(t) not between 1 and 30
           or t <> btrim(t)
           or t ~ '\s\s'
           or t ~ '[[:cntrl:]]'
     )
     and (select count(distinct lower(t)) from unnest(tags) as t)
         = coalesce(cardinality(tags), 0);
$$;

alter table public.cards
  add column tags text[] not null default '{}'
  constraint cards_tags_valid check (public.card_tags_valid(tags));

-- Finding cards by tag.
create index cards_tags_idx on public.cards using gin (tags);
