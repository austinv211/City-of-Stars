-- Evolution and ultimate forms (plan wild-forms-addon R5, R6; decisions 0060,
-- 0061). Generic additions to the campaign mechanics engine, which Wild
-- Forms' bundle uses and any campaign may:
--   * add-on rows keep their bundle key, so an add-on finds its own rows;
--   * an ability can need a meter value before it's used;
--   * a transforming ability carries the form it applies, and applying it
--     (directly or on approval) sets the character's transformation in the
--     same transaction as its cost and triggers;
--   * an encounter's end is a trigger event, optionally only for a
--     character still in Wild Shape.

-- ── Columns ──────────────────────────────────────────────────────────────────

alter table public.campaign_meters    add column addon_key text;
alter table public.campaign_abilities add column addon_key text;
create unique index campaign_meters_addon_key
  on public.campaign_meters (campaign_id, addon_id, addon_key) where addon_key is not null;
create unique index campaign_abilities_addon_key
  on public.campaign_abilities (campaign_id, addon_id, addon_key) where addon_key is not null;

alter table public.campaign_abilities
  add column requires_meter_id uuid references public.campaign_meters(id) on delete set null,
  add column requires_value integer,
  add column transforms boolean not null default false,
  add constraint campaign_abilities_requires check (
    (requires_meter_id is null) = (requires_value is null)
  );

alter table public.ability_requests
  add column details jsonb,
  add constraint ability_requests_details check (
    details is null or (jsonb_typeof(details) = 'object' and length(details::text) <= 2000)
  );

alter table public.mechanic_triggers drop constraint mechanic_triggers_event_kind_check;
alter table public.mechanic_triggers
  add constraint mechanic_triggers_event_kind_check check (
    event_kind in ('ability_used', 'meter_reaches', 'short_rest', 'long_rest', 'encounter_ended')
  ),
  add column event_condition text check (event_condition in ('wild_shape'));

-- ── Bundles keep keys and the new fields ────────────────────────────────────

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
    insert into public.campaign_abilities (campaign_id, addon_id, addon_key, name, description,
                                           cost_meter_id, cost_amount, who, slot, requires_meter_id,
                                           requires_value, transforms, position)
    values (p_campaign_id, p_addon_id, item->>'key', item->>'name', item->>'description',
            (ids->>('meter:' || (item->>'cost_meter')))::uuid, coalesce((item->>'cost_amount')::int, 0),
            coalesce(item->>'who', 'approval'), item->>'slot',
            (ids->>('meter:' || (item->>'requires_meter')))::uuid, (item->>'requires_value')::int,
            coalesce((item->>'transforms')::boolean, false), 1000 + pos)
    returning id into new_id;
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

-- An add-on switched on before its module had a bundle (Wild Forms before 3c)
-- has nothing installed. The DM's app calls this on load: it installs the
-- bundle only while the add-on is on and nothing of it exists yet.
create or replace function public.sync_addon_bundle(
  p_campaign_id uuid, p_addon_id text, p_bundle jsonb
)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_campaign_dm(p_campaign_id) then
    raise exception 'Only the DM installs add-on mechanics' using errcode = '42501';
  end if;
  perform 1 from public.campaign_addons
    where campaign_id = p_campaign_id and addon_id = p_addon_id and enabled
    for update;
  if not found then return; end if;
  if exists (select 1 from public.campaign_meters where campaign_id = p_campaign_id and addon_id = p_addon_id)
     or exists (select 1 from public.campaign_abilities where campaign_id = p_campaign_id and addon_id = p_addon_id)
     or exists (select 1 from public.mechanic_triggers where campaign_id = p_campaign_id and addon_id = p_addon_id)
  then
    return;
  end if;
  perform public.install_addon_bundle(p_campaign_id, p_addon_id, p_bundle);
end $$;

-- ── Triggers can wait for a condition ──────────────────────────────────────

create or replace function public.mechanics_fire(
  p_campaign_id uuid, p_event text, p_ability_id uuid, p_meter_id uuid,
  p_old integer, p_new integer, p_character_id uuid, p_fired uuid[]
) returns uuid[] language plpgsql security definer set search_path = '' as $$
declare
  t public.mechanic_triggers;
  fired uuid[] := p_fired;
  cause text;
  in_wild_shape boolean := exists (
    select 1 from public.characters
    where id = p_character_id and transformation ->> 'kind' = 'wild_shape');
begin
  for t in
    select * from public.mechanic_triggers
    where campaign_id = p_campaign_id and enabled and event_kind = p_event
      and (p_event <> 'ability_used' or event_ability_id is null or event_ability_id = p_ability_id)
      and (p_event <> 'meter_reaches' or (event_meter_id = p_meter_id
           and p_old < event_value and p_new >= event_value))
      and (event_condition is null or (event_condition = 'wild_shape' and in_wild_shape))
    order by position, created_at
  loop
    continue when t.id = any(fired);
    fired := fired || t.id;
    cause := case p_event
      when 'short_rest' then 'Short rest'
      when 'long_rest' then 'Long rest'
      when 'encounter_ended' then
        case when t.event_condition = 'wild_shape' then 'Ended an encounter in Wild Shape'
             else 'Encounter ended' end
      else 'Trigger' end;
    fired := public.mechanics_apply(t, p_character_id, cause, fired);
  end loop;
  return fired;
end $$;

-- ── Using an ability: a required value, and a form to apply ────────────────

-- Refuses an ability whose required meter is below its value.
create or replace function public.mechanics_require(p_ability public.campaign_abilities, p_character_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  mtr public.campaign_meters;
begin
  if p_ability.requires_meter_id is null then return; end if;
  select * into mtr from public.campaign_meters where id = p_ability.requires_meter_id;
  if public.mechanics_value(mtr, case when mtr.scope = 'party' then null else p_character_id end)
     < p_ability.requires_value then
    raise exception '% needs % at %', p_ability.name, mtr.name, p_ability.requires_value
      using errcode = '22023';
  end if;
end $$;

-- A transforming ability's details: { "transformation": { "kind", "form" } }.
-- Other abilities take none.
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
     or length(coalesce(t ->> 'form', '')) not between 1 and 80 then
    raise exception '% needs a form to take', p_ability.name using errcode = '22023';
  end if;
end $$;

-- Applies an ability: the form first, so its triggers see the new state, then
-- the cost and triggers. Callers check who may.
create or replace function public.mechanics_apply_ability(
  p_ability public.campaign_abilities, p_character_id uuid, p_details jsonb
) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform public.mechanics_require(p_ability, p_character_id);
  if p_ability.transforms then
    update public.characters
    set transformation = jsonb_build_object(
      'kind', p_details -> 'transformation' ->> 'kind',
      'form', p_details -> 'transformation' ->> 'form',
      'started_at', now(),
      'by', auth.uid())
    where id = p_character_id;
  end if;
  perform public.mechanics_use(p_ability, p_character_id);
end $$;

drop function public.use_ability(uuid, uuid);
create function public.use_ability(p_ability_id uuid, p_character_id uuid, p_details jsonb default null)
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

create or replace function public.answer_ability_request(p_request_id uuid, p_approve boolean)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  r public.ability_requests;
  ab public.campaign_abilities;
begin
  select * into r from public.ability_requests where id = p_request_id for update;
  if r.id is null or not public.is_campaign_dm(r.campaign_id) then
    raise exception 'Only the DM answers requests' using errcode = '42501';
  end if;
  if r.status <> 'open' then
    raise exception 'This request was already answered' using errcode = '40001';
  end if;
  if p_approve then
    select * into ab from public.campaign_abilities where id = r.ability_id;
    perform public.mechanics_apply_ability(ab, r.character_id, r.details);
  end if;
  update public.ability_requests
  set status = case when p_approve then 'approved' else 'declined' end,
      answered_at = now(), answered_by = auth.uid()
  where id = r.id;
  return jsonb_build_object('status', case when p_approve then 'approved' else 'declined' end);
end $$;

-- ── An encounter's end is an event ──────────────────────────────────────────

-- Fires `encounter_ended` once for each character in an encounter that goes
-- from active to completed.
create or replace function public.mechanics_encounter_ended()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  ch uuid;
begin
  for ch in
    select distinct p.character_id from public.encounter_participants p
    join public.characters c on c.id = p.character_id and c.campaign_id = new.campaign_id
    where p.encounter_id = new.id
  loop
    perform public.mechanics_fire(new.campaign_id, 'encounter_ended', null, null, null, null, ch, '{}');
  end loop;
  return null;
end $$;

create trigger encounters_mechanics_ended
  after update of status on public.encounters
  for each row when (old.status = 'active' and new.status = 'completed')
  execute function public.mechanics_encounter_ended();

-- ── Ultimate forms end like Wild Shape (decision 0061) ─────────────────────

create or replace function public.end_wild_shape()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.transformation ->> 'kind' in ('wild_shape', 'ultimate')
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

-- ── Grants ───────────────────────────────────────────────────────────────────

revoke all on function public.mechanics_require(public.campaign_abilities, uuid),
  public.mechanics_check_details(public.campaign_abilities, jsonb),
  public.mechanics_apply_ability(public.campaign_abilities, uuid, jsonb),
  public.mechanics_encounter_ended(),
  public.end_wild_shape()
  from public, anon, authenticated;
revoke all on function public.sync_addon_bundle(uuid, text, jsonb) from public, anon;
grant execute on function public.sync_addon_bundle(uuid, text, jsonb) to authenticated;
revoke all on function public.use_ability(uuid, uuid, jsonb) from public, anon;
grant execute on function public.use_ability(uuid, uuid, jsonb) to authenticated;
