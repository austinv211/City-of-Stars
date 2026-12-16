-- Wild Forms stage 3a (plan wild-forms-addon R1b, R1f; decisions 0053, 0054).
--
-- One transformation per character: Wild Shape now, and later Polymorph,
-- disguises and ultimate forms. `wild_shape` stays in step for one release so
-- older apps keep working; drop it and sync_wild_shape after that.

alter table public.characters
  add column transformation jsonb
    constraint characters_transformation_kind check (
      transformation is null
      or transformation ->> 'kind' in ('wild_shape', 'polymorph', 'disguise', 'ultimate')
    );

update public.characters
set transformation = jsonb_build_object(
  'kind', 'wild_shape',
  'form', wild_shape,
  'started_at', now(),
  'by', owner_id
)
where wild_shape is not null;

-- Runs first (triggers fire in name order): whichever column this write
-- changed is the one to follow.
create or replace function public.sync_wild_shape()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE'
     and new.wild_shape is distinct from old.wild_shape
     and new.transformation is not distinct from old.transformation then
    -- An older app shape-shifted or returned.
    new.transformation := case
      when new.wild_shape is null then null
      else jsonb_build_object(
        'kind', 'wild_shape',
        'form', new.wild_shape,
        'started_at', now(),
        'by', auth.uid()
      )
    end;
  else
    new.wild_shape := case
      when new.transformation ->> 'kind' = 'wild_shape' then new.transformation ->> 'form'
      else null
    end;
  end if;
  return new;
end;
$$;

create trigger a_sync_wild_shape
  before insert or update on public.characters
  for each row execute function public.sync_wild_shape();

-- Then: Incapacitated, a condition that includes it, or 0 HP ends a Wild
-- Shape form (2024 rules; decision 0054). Other kinds end by their own rules.
create or replace function public.end_wild_shape()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.transformation ->> 'kind' = 'wild_shape'
     and (
       new.hp_current <= 0
       or new.conditions && array['Incapacitated', 'Paralyzed', 'Petrified', 'Stunned', 'Unconscious']
     ) then
    new.transformation := null;
    new.wild_shape := null;
  end if;
  return new;
end;
$$;

create trigger b_end_wild_shape
  before insert or update on public.characters
  for each row execute function public.end_wild_shape();

revoke all on function public.sync_wild_shape() from public, anon, authenticated;
revoke all on function public.end_wild_shape() from public, anon, authenticated;
