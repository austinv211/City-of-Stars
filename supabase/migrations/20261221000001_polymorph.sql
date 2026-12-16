-- Polymorph and disguises (plan wild-forms-addon R7; decisions 0069, 0070).
-- Generic additions to the campaign mechanics engine, which Wild Forms'
-- Polymorph uses and any campaign may:
--   * a transforming ability can name another character in the campaign as
--     its target;
--   * an ability can spend one of the user's spell slots of at least a level;
--   * an ability can need the user's concentration: applying it marks them
--     concentrating, the transformation keeps who cast it, and either ending
--     ends the other.
-- A Polymorph's form also ends when its Temporary Hit Points run out, and a
-- disguise is a name (and maybe a picture) with no numbers.

-- ── Columns ──────────────────────────────────────────────────────────────────

alter table public.campaign_abilities
  add column targets_others boolean not null default false,
  add column spell_slot smallint check (spell_slot between 1 and 9),
  add column concentration boolean not null default false;

alter table public.characters
  add constraint characters_transformation_disguise check (
    transformation is null
    or transformation ->> 'kind' <> 'disguise'
    or (
      length(coalesce(transformation ->> 'form', '')) between 1 and 60
      and length(coalesce(transformation ->> 'art', '')) <= 500
    )
  );

-- ── Bundles carry the new fields; a sync adds missing abilities ─────────────

create or replace function public.install_addon_bundle(
  p_campaign_id uuid, p_addon_id text, p_bundle jsonb
)
returns void language plpgsql security definer set search_path = '' as $$
declare
  ids jsonb := '{}'::jsonb;
  item jsonb;
  new_id uuid;
  pos integer := 0;
begin
  for item in select * from jsonb_array_elements(coalesce(p_bundle->'meters', '[]'::jsonb)) loop
    insert into public.campaign_meters (campaign_id, addon_id, addon_key, scope, name, description,
                                        icon, color, min_value, max_value, start_value, position)
    values (p_campaign_id, p_addon_id, item->>'key', item->>'scope', item->>'name',
            item->>'description', item->>'icon', coalesce(item->>'color', 'indigo'),
            coalesce((item->>'min_value')::int, 0), (item->>'max_value')::int,
            coalesce((item->>'start_value')::int, 0), 1000 + pos)
    returning id into new_id;
    ids := ids || jsonb_build_object('meter:' || (item->>'key'), new_id);
    pos := pos + 1;
  end loop;

  for item in select * from jsonb_array_elements(coalesce(p_bundle->'abilities', '[]'::jsonb)) loop
    new_id := public.install_bundle_ability(p_campaign_id, p_addon_id, item, ids, 1000 + pos);
    ids := ids || jsonb_build_object('ability:' || (item->>'key'), new_id);
    pos := pos + 1;
  end loop;

  for item in select * from jsonb_array_elements(coalesce(p_bundle->'triggers', '[]'::jsonb)) loop
    insert into public.mechanic_triggers (campaign_id, addon_id, event_kind, event_ability_id,
                                          event_meter_id, event_value, event_condition, effect,
                                          amount, message, target, target_meter_id, position)
    values (p_campaign_id, p_addon_id, item->>'event_kind',
            (ids->>('ability:' || (item->>'event_ability')))::uuid,
            (ids->>('meter:' || (item->>'event_meter')))::uuid, (item->>'event_value')::int,
            item->>'event_condition', item->>'effect', item->>'amount', item->>'message',
            coalesce(item->>'target', 'same'),
            (ids->>('meter:' || (item->>'target_meter')))::uuid, 1000 + pos);
    pos := pos + 1;
  end loop;
end $$;

-- One bundle ability. `ids` maps the bundle's meter keys to their rows.
create function public.install_bundle_ability(
  p_campaign_id uuid, p_addon_id text, item jsonb, ids jsonb, p_position integer
)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  new_id uuid;
begin
  insert into public.campaign_abilities (campaign_id, addon_id, addon_key, name, description,
                                         cost_meter_id, cost_amount, who, slot, requires_meter_id,
                                         requires_value, transforms, targets_others, spell_slot,
                                         concentration, position)
  values (p_campaign_id, p_addon_id, item->>'key', item->>'name', item->>'description',
          (ids->>('meter:' || (item->>'cost_meter')))::uuid, coalesce((item->>'cost_amount')::int, 0),
          coalesce(item->>'who', 'approval'), item->>'slot',
          (ids->>('meter:' || (item->>'requires_meter')))::uuid, (item->>'requires_value')::int,
          coalesce((item->>'transforms')::boolean, false),
          coalesce((item->>'targets_others')::boolean, false),
          (item->>'spell_slot')::smallint,
          coalesce((item->>'concentration')::boolean, false), p_position)
  returning id into new_id;
  return new_id;
end $$;

-- Installs the bundle while the add-on is on and nothing of it exists yet;
-- once installed, adds only the abilities missing by key (Polymorph, for a
-- campaign that switched Wild Forms on before 3d2).
create or replace function public.sync_addon_bundle(
  p_campaign_id uuid, p_addon_id text, p_bundle jsonb
)
returns void language plpgsql security definer set search_path = '' as $$
declare
  ids jsonb;
  item jsonb;
  pos integer;
begin
  if not public.is_campaign_dm(p_campaign_id) then
    raise exception 'Only the DM installs add-on mechanics' using errcode = '42501';
  end if;
  perform 1 from public.campaign_addons
    where campaign_id = p_campaign_id and addon_id = p_addon_id and enabled
    for update;
  if not found then return; end if;
  if not exists (select 1 from public.campaign_meters where campaign_id = p_campaign_id and addon_id = p_addon_id)
     and not exists (select 1 from public.campaign_abilities where campaign_id = p_campaign_id and addon_id = p_addon_id)
     and not exists (select 1 from public.mechanic_triggers where campaign_id = p_campaign_id and addon_id = p_addon_id)
  then
    perform public.install_addon_bundle(p_campaign_id, p_addon_id, p_bundle);
    return;
  end if;

  select coalesce(jsonb_object_agg('meter:' || addon_key, id), '{}'::jsonb) into ids
    from public.campaign_meters
    where campaign_id = p_campaign_id and addon_id = p_addon_id and addon_key is not null;
  select coalesce(max(position), 1000) + 1 into pos
    from public.campaign_abilities where campaign_id = p_campaign_id;
  for item in select * from jsonb_array_elements(coalesce(p_bundle->'abilities', '[]'::jsonb)) loop
    if not exists (select 1 from public.campaign_abilities
                   where campaign_id = p_campaign_id and addon_id = p_addon_id
                     and addon_key = item->>'key') then
      perform public.install_bundle_ability(p_campaign_id, p_addon_id, item, ids, pos);
      pos := pos + 1;
    end if;
  end loop;
end $$;

-- ── Details: a Polymorph names its Beast's HP and maybe a target ────────────

create or replace function public.mechanics_check_details(p_ability public.campaign_abilities, p_details jsonb)
returns void language plpgsql immutable set search_path = '' as $$
declare
  t jsonb := p_details -> 'transformation';
begin
  if not p_ability.transforms then
    if p_details is not null then
      raise exception '% takes no details', p_ability.name using errcode = '22023';
    end if;
    return;
  end if;
  if t is null or jsonb_typeof(t) <> 'object'
     or t ->> 'kind' not in ('ultimate', 'polymorph')
     or length(coalesce(t ->> 'form', '')) not between 1 and 80
     or (t ->> 'kind' = 'polymorph'
         and coalesce(t ->> 'hp', '') !~ '^[1-9][0-9]{0,2}$') then
    raise exception '% needs a form to take', p_ability.name using errcode = '22023';
  end if;
  if p_details is not null and p_details ? 'target' and not p_ability.targets_others then
    raise exception '% can''t target another character', p_ability.name using errcode = '22023';
  end if;
end $$;

-- The character a transforming ability changes: its target, or the user.
create function public.mechanics_target(
  p_ability public.campaign_abilities, p_character_id uuid, p_details jsonb
)
returns uuid language plpgsql stable security definer set search_path = '' as $$
declare
  target uuid;
begin
  if p_details is null or not (p_details ? 'target') then return p_character_id; end if;
  begin
    target := (p_details ->> 'target')::uuid;
  exception when invalid_text_representation then
    raise exception 'The target is not in this campaign' using errcode = '22023';
  end;
  if not exists (select 1 from public.characters
                 where id = target and campaign_id = p_ability.campaign_id) then
    raise exception 'The target is not in this campaign' using errcode = '22023';
  end if;
  return target;
end $$;

-- ── Applying: slot, concentration, then the form ────────────────────────────

-- Spends the user's lowest free slot of at least `p_level`.
create function public.mechanics_spend_slot(p_character_id uuid, p_level smallint)
returns void language plpgsql security definer set search_path = '' as $$
declare
  slot uuid;
begin
  select id into slot from public.character_spell_slots
    where character_id = p_character_id and spell_level >= p_level
      and slots_expended < slots_total
    order by spell_level
    limit 1
    for update;
  if slot is null then
    raise exception 'No spell slot of level % or higher left', p_level using errcode = '22023';
  end if;
  update public.character_spell_slots set slots_expended = slots_expended + 1 where id = slot;
end $$;

create or replace function public.mechanics_apply_ability(
  p_ability public.campaign_abilities, p_character_id uuid, p_details jsonb
) returns void language plpgsql security definer set search_path = '' as $$
declare
  target uuid := public.mechanics_target(p_ability, p_character_id, p_details);
  t jsonb := p_details -> 'transformation';
begin
  perform public.mechanics_require(p_ability, p_character_id);
  if p_ability.spell_slot is not null then
    perform public.mechanics_spend_slot(p_character_id, p_ability.spell_slot);
  end if;
  if p_ability.concentration then
    -- A new concentration ends the old one, and whatever it kept going: drop
    -- it first, so a second cast of the same spell still ends the first.
    update public.characters set concentrating_on = null
      where id = p_character_id and concentrating_on is not null;
    update public.characters set concentrating_on = p_ability.name where id = p_character_id;
  end if;
  if p_ability.transforms then
    update public.characters
    set transformation = jsonb_strip_nulls(jsonb_build_object(
          'kind', t ->> 'kind',
          'form', t ->> 'form',
          'started_at', now(),
          'by', auth.uid(),
          'caster', case when p_ability.concentration then p_character_id end,
          'spell', case when p_ability.concentration then p_ability.name end)),
        hp_temp = case when t ->> 'kind' = 'polymorph' then (t ->> 'hp')::int else hp_temp end
    where id = target;
  end if;
  perform public.mechanics_use(p_ability, p_character_id);
end $$;

-- A use names its target before it's asked for, so a request can't wait on
-- a character who isn't there.
create or replace function public.use_ability(p_ability_id uuid, p_character_id uuid, p_details jsonb default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  ab public.campaign_abilities;
  is_dm boolean;
  is_owner boolean;
  req uuid;
begin
  select * into ab from public.campaign_abilities where id = p_ability_id;
  if ab.id is null then raise exception 'No such ability' using errcode = '22023'; end if;
  is_dm := public.is_campaign_dm(ab.campaign_id);
  is_owner := exists (select 1 from public.characters
    where id = p_character_id and owner_id = auth.uid() and campaign_id = ab.campaign_id);
  if not (is_dm or is_owner) then
    raise exception 'Not your character' using errcode = '42501';
  end if;
  if not exists (select 1 from public.characters where id = p_character_id and campaign_id = ab.campaign_id) then
    raise exception 'Character is not in this campaign' using errcode = '22023';
  end if;
  if not ab.enabled or not (ab.all_characters or p_character_id = any(ab.character_ids)) then
    raise exception 'This character can''t use that ability' using errcode = '22023';
  end if;
  perform public.mechanics_check_details(ab, p_details);
  perform public.mechanics_target(ab, p_character_id, p_details);
  perform public.mechanics_require(ab, p_character_id);

  if is_dm or ab.who = 'player' then
    perform public.mechanics_apply_ability(ab, p_character_id, p_details);
    return jsonb_build_object('status', 'applied');
  end if;
  if ab.who = 'dm' then
    raise exception 'Only the DM uses this ability' using errcode = '42501';
  end if;
  insert into public.ability_requests (campaign_id, ability_id, character_id, requested_by, details)
  values (ab.campaign_id, ab.id, p_character_id, auth.uid(), p_details)
  returning id into req;
  return jsonb_build_object('status', 'requested', 'request_id', req);
end $$;

-- ── Ending a cast form ──────────────────────────────────────────────────────

-- Only the engine links a form to a caster's concentration. A form a client
-- writes directly loses `caster` and `spell`, so nobody can forge a link that
-- would end someone else's concentration. (Inside the engine's SECURITY
-- DEFINER functions, current_user is their owner, not `authenticated`.)
create function public.guard_cast_form()
returns trigger language plpgsql set search_path = '' as $$
begin
  if current_user in ('authenticated', 'anon')
     and new.transformation is not null
     and (tg_op = 'INSERT' or new.transformation is distinct from old.transformation) then
    new.transformation := new.transformation - 'caster' - 'spell';
  end if;
  return new;
end $$;

-- Named to run after b_end_wild_shape and before c_end_cast_form.
create trigger bb_guard_cast_form
  before insert or update on public.characters
  for each row execute function public.guard_cast_form();

-- On the character's own row: a Polymorph ends at 0 Temporary Hit Points; a
-- caster who stops concentrating ends the form they hold on themselves; a
-- Polymorph that ends or is replaced takes its Temporary Hit Points with it;
-- a cast form that ends takes the caster's concentration if they are in it.
create function public.end_cast_form()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.transformation ->> 'kind' = 'polymorph' and new.hp_temp <= 0 then
    new.transformation := null;
  end if;
  if old.concentrating_on is not null
     and new.concentrating_on is distinct from old.concentrating_on
     and new.transformation ->> 'caster' = new.id::text
     and new.transformation is not distinct from old.transformation then
    new.transformation := null;
  end if;
  if old.transformation ->> 'caster' is not null
     and new.transformation is distinct from old.transformation then
    -- Its Temporary Hit Points go with it, unless Wild Shape just set its own.
    if old.transformation ->> 'kind' = 'polymorph'
       and new.transformation ->> 'kind' is distinct from 'wild_shape' then
      new.hp_temp := 0;
    end if;
    if old.transformation ->> 'caster' = new.id::text
       and new.concentrating_on = old.transformation ->> 'spell' then
      new.concentrating_on := null;
    end if;
  end if;
  return new;
end $$;

create trigger c_end_cast_form
  before update on public.characters
  for each row execute function public.end_cast_form();

-- Across characters: a caster who stops concentrating ends the forms they
-- hold on others; a form held on someone else that ends ends the caster's
-- concentration on it.
create function public.end_cast_form_links()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if old.concentrating_on is not null
     and new.concentrating_on is distinct from old.concentrating_on then
    update public.characters set transformation = null
      where id <> new.id
        and transformation ->> 'caster' = new.id::text
        and transformation ->> 'spell' = old.concentrating_on;
  end if;
  if old.transformation ->> 'caster' is not null
     and old.transformation ->> 'caster' <> new.id::text
     and new.transformation is distinct from old.transformation then
    update public.characters set concentrating_on = null
      where id = (old.transformation ->> 'caster')::uuid
        and concentrating_on = old.transformation ->> 'spell';
  end if;
  return null;
end $$;

-- Not `update of`: a form the row's own trigger ended isn't in the SET list.
create trigger end_cast_form_links
  after update on public.characters
  for each row execute function public.end_cast_form_links();

-- ── Grants ───────────────────────────────────────────────────────────────────

revoke all on function public.install_bundle_ability(uuid, text, jsonb, jsonb, integer),
  public.mechanics_target(public.campaign_abilities, uuid, jsonb),
  public.mechanics_spend_slot(uuid, smallint),
  public.guard_cast_form(),
  public.end_cast_form(),
  public.end_cast_form_links()
  from public, anon, authenticated;
