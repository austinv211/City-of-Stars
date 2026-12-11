-- Species (Skillful, Keen Senses) and subclasses (Student of War, Fey
-- Wanderer) grant skills too; the rules engine records where each came from.
alter table public.character_proficiencies
  drop constraint if exists character_proficiencies_source_check;
alter table public.character_proficiencies
  add constraint character_proficiencies_source_check
  check (source in ('class', 'subclass', 'background', 'species', 'feat'));
