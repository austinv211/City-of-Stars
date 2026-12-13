-- Decision 0020: the Beast form a Druid is shape-shifted into (a monster
-- key from the ruleset), or null. The sheet shows the form's numbers while
-- it's set; nothing else about the character changes.
alter table public.characters
  add column wild_shape text;
