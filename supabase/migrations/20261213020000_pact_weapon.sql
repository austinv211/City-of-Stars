-- Decision 0021: a Pact of the Blade Warlock marks one inventory weapon as
-- the pact weapon; its attack row uses CHA and counts as proficient.
alter table public.character_inventory
  add column is_pact_weapon boolean not null default false;

-- At most one pact weapon per character.
create unique index character_inventory_one_pact_weapon
  on public.character_inventory (character_id)
  where is_pact_weapon;
