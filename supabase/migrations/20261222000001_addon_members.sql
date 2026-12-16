-- Add-on rows for chosen characters, and abilities that heal (Crimson
-- Thirst 4a: plan crimson-thirst-addon R1, R8; decisions 0077, 0078).
-- Generic engine additions:
--   * a meter can apply to chosen characters, like an ability; a bundle row
--     marked "members" applies to no one until set_addon_member adds them;
--   * an ability can heal its user by an amount in its details.

-- ── Columns ──────────────────────────────────────────────────────────────────

alter table public.campaign_meters
  add column all_characters boolean not null default true,
  add column character_ids uuid[] not null default '{}';

alter table public.campaign_abilities
  add column heals boolean not null default false;

-- ── Bundles: "members" and "heals" ──────────────────────────────────────────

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
                                        icon, color, min_value, max_value, start_value,
                                        all_characters, position)
    values (p_campaign_id, p_addon_id, item->>'key', item->>'scope', item->>'name',
            item->>'description', item->>'icon', coalesce(item->>'color', 'indigo'),
            coalesce((item->>'min_value')::int, 0), (item->>'max_value')::int,
            coalesce((item->>'start_value')::int, 0),
            not coalesce((item->>'members')::boolean, false), 1000 + pos)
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

create or replace function public.install_bundle_ability(
  p_campaign_id uuid, p_addon_id text, item jsonb, ids jsonb, p_position integer
)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  new_id uuid;
begin
  insert into public.campaign_abilities (campaign_id, addon_id, addon_key, name, description,
                                         cost_meter_id, cost_amount, who, slot, requires_meter_id,
                                         requires_value, transforms, targets_others, spell_slot,
                                         concentration, heals, all_characters, position)
  values (p_campaign_id, p_addon_id, item->>'key', item->>'name', item->>'description',
          (ids->>('meter:' || (item->>'cost_meter')))::uuid, coalesce((item->>'cost_amount')::int, 0),
          coalesce(item->>'who', 'approval'), item->>'slot',
          (ids->>('meter:' || (item->>'requires_meter')))::uuid, (item->>'requires_value')::int,
          coalesce((item->>'transforms')::boolean, false),
          coalesce((item->>'targets_others')::boolean, false),
          (item->>'spell_slot')::smallint,
          coalesce((item->>'concentration')::boolean, false),
          coalesce((item->>'heals')::boolean, false),
          not coalesce((item->>'members')::boolean, false), p_position)
  returning id into new_id;
  return new_id;
end $$;

-- ── Membership ──────────────────────────────────────────────────────────────

-- Adds a character to, or removes them from, every one of an add-on's rows
-- that applies to chosen characters. Adding starts each such character meter
-- over at its start value; removing keeps values and their log. The DM may
-- change anyone in the campaign; an owner may only add their own character,
-- when the DM allows it, while it is new (within an hour of creation).
create function public.set_addon_member(
  p_campaign_id uuid, p_addon_id text, p_character_id uuid, p_member boolean
)
returns void language plpgsql security definer set search_path = '' as $$
declare
  ch public.characters;
  addon public.campaign_addons;
  mtr public.campaign_meters;
begin
  select * into ch from public.characters
    where id = p_character_id and campaign_id = p_campaign_id;
  if ch.id is null then
    raise exception 'Character is not in this campaign' using errcode = '22023';
  end if;
  select * into addon from public.campaign_addons
    where campaign_id = p_campaign_id and addon_id = p_addon_id and enabled;
  if addon.campaign_id is null then
    raise exception 'That add-on is off in this campaign' using errcode = '22023';
  end if;
  if not public.is_campaign_dm(p_campaign_id)
     and not (p_member
              and ch.owner_id = auth.uid()
              and coalesce((addon.settings ->> 'players_may_join')::boolean, false)
              and ch.created_at > now() - interval '1 hour') then
    raise exception 'Only the DM can change that' using errcode = '42501';
  end if;

  if p_member then
    update public.campaign_meters set character_ids = array_append(character_ids, p_character_id)
      where campaign_id = p_campaign_id and addon_id = p_addon_id and not all_characters
        and not (p_character_id = any(character_ids));
    update public.campaign_abilities set character_ids = array_append(character_ids, p_character_id)
      where campaign_id = p_campaign_id and addon_id = p_addon_id and not all_characters
        and not (p_character_id = any(character_ids));
    for mtr in select * from public.campaign_meters
               where campaign_id = p_campaign_id and addon_id = p_addon_id
                 and not all_characters and scope = 'character' loop
      perform public.mechanics_set(mtr.id, p_character_id, mtr.start_value, 'Became a member', '{}');
    end loop;
  else
    update public.campaign_meters set character_ids = array_remove(character_ids, p_character_id)
      where campaign_id = p_campaign_id and addon_id = p_addon_id and not all_characters;
    update public.campaign_abilities set character_ids = array_remove(character_ids, p_character_id)
      where campaign_id = p_campaign_id and addon_id = p_addon_id and not all_characters;
  end if;
end $$;

-- ── Healing ──────────────────────────────────────────────────────────────────

create or replace function public.mechanics_check_details(p_ability public.campaign_abilities, p_details jsonb)
returns void language plpgsql immutable set search_path = '' as $$
declare
  t jsonb := p_details -> 'transformation';
begin
  if p_ability.heals then
    if p_details is null or jsonb_typeof(p_details -> 'heal') is distinct from 'number'
       or (p_details ->> 'heal')::numeric not between 1 and 999
       or (p_details ->> 'heal')::numeric <> trunc((p_details ->> 'heal')::numeric) then
      raise exception '% needs an amount to heal, 1 to 999', p_ability.name using errcode = '22023';
    end if;
    return;
  end if;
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

-- A healing ability whose cost would pass its meter's maximum is refused:
-- a vampire at Hunger 5 feeds before healing again.
create function public.mechanics_check_heal(p_ability public.campaign_abilities, p_character_id uuid)
returns void language plpgsql stable security definer set search_path = '' as $$
declare
  mtr public.campaign_meters;
begin
  if not p_ability.heals or p_ability.cost_meter_id is null or p_ability.cost_amount = 0 then
    return;
  end if;
  select * into mtr from public.campaign_meters where id = p_ability.cost_meter_id;
  if public.mechanics_value(mtr, case when mtr.scope = 'party' then null else p_character_id end)
       + p_ability.cost_amount > mtr.max_value then
    raise exception 'Can''t heal: % is full', mtr.name using errcode = '22023';
  end if;
end $$;

create or replace function public.mechanics_apply_ability(
  p_ability public.campaign_abilities, p_character_id uuid, p_details jsonb
) returns void language plpgsql security definer set search_path = '' as $$
declare
  target uuid := public.mechanics_target(p_ability, p_character_id, p_details);
  t jsonb := p_details -> 'transformation';
begin
  perform public.mechanics_require(p_ability, p_character_id);
  perform public.mechanics_check_heal(p_ability, p_character_id);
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
  if p_ability.heals then
    update public.characters
    set hp_current = least(coalesce(hp_max, 2147483647),
                           coalesce(hp_current, 0) + (p_details ->> 'heal')::int)
    where id = p_character_id;
  end if;
  perform public.mechanics_use(p_ability, p_character_id);
end $$;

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
  perform public.mechanics_check_heal(ab, p_character_id);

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

-- ── Grants ───────────────────────────────────────────────────────────────────

revoke all on function public.mechanics_check_heal(public.campaign_abilities, uuid)
  from public, anon, authenticated;
revoke all on function public.set_addon_member(uuid, text, uuid, boolean) from public, anon;
grant execute on function public.set_addon_member(uuid, text, uuid, boolean) to authenticated;
