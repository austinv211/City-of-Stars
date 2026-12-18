-- Turn-start saves from the database, as add-on triggers (#57, decision 0098).
-- A `turn_started` event fired when an active encounter's turn moves, a
-- `request_save` effect, and keyed add-on triggers that bundle sync adds.

-- ── Columns and checks ──────────────────────────────────────────────────────

alter table public.mechanic_triggers drop constraint mechanic_triggers_event_kind_check;
alter table public.mechanic_triggers drop constraint mechanic_triggers_effect_check;
alter table public.mechanic_triggers
  add constraint mechanic_triggers_event_kind_check check (
    event_kind in ('ability_used', 'meter_reaches', 'short_rest', 'long_rest',
                   'encounter_ended', 'turn_started')
  ),
  add constraint mechanic_triggers_effect_check check (
    effect in ('add', 'subtract', 'reset_min', 'reset_max', 'notify', 'request_save')
  ),
  add column addon_key text check (length(addon_key) between 1 and 60),
  add column save_ability text check (save_ability in ('strength', 'dexterity', 'constitution',
                                                       'intelligence', 'wisdom', 'charisma')),
  add column save_dc integer check (save_dc between 1 and 40),
  add constraint mechanic_triggers_save_shape check (
    effect <> 'request_save' or (
      save_ability is not null and save_dc is not null and target_meter_id is not null
      and amount ~ '^\s*\d+\s*$' and target = 'same'
    )
  );

create unique index mechanic_triggers_addon_key
  on public.mechanic_triggers (campaign_id, addon_id, addon_key)
  where addon_key is not null;

-- ── Asking for the save ─────────────────────────────────────────────────────

-- Sends the trigger's save to the character, once for the key, as the
-- campaign's DM. Nothing when the fail's meter is already there.
create or replace function public.mechanics_request_save(
  t public.mechanic_triggers, p_character_id uuid, p_encounter_id uuid, p_key text
) returns void language plpgsql security definer set search_path = '' as $$
declare
  mtr public.campaign_meters;
  fail_value integer := trim(t.amount)::int;
  dm uuid;
  req uuid;
begin
  select * into mtr from public.campaign_meters where id = t.target_meter_id and enabled;
  if mtr.id is null or public.mechanics_value(mtr, p_character_id) >= fail_value then
    return;
  end if;
  select coalesce(
    (select user_id from public.campaign_members
     where campaign_id = t.campaign_id and role = 'dm' order by joined_at limit 1),
    (select created_by from public.campaigns where id = t.campaign_id)
  ) into dm;
  insert into public.roll_requests (campaign_id, encounter_id, created_by, kind, ability,
                                    show_dc, advantage, message, on_fail, request_key)
  values (t.campaign_id, p_encounter_id, dm, 'save', t.save_ability, true, 'normal',
          coalesce(t.message, ''), jsonb_build_object('meter_id', mtr.id, 'value', fail_value),
          p_key)
  on conflict do nothing
  returning id into req;
  if req is null then return; end if;
  insert into public.roll_request_dcs (request_id, dc) values (req, t.save_dc);
  insert into public.roll_request_targets (request_id, campaign_id, character_id)
  values (req, t.campaign_id, p_character_id);
end $$;

-- ── A turn's start is an event ──────────────────────────────────────────────

-- Fires `turn_started` for the character whose turn it now is. A trigger
-- with a meter fires only while the character's value is at least its value.
create or replace function public.mechanics_turn_started()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  ch uuid;
  t public.mechanic_triggers;
  mtr public.campaign_meters;
begin
  select p.character_id into ch from public.encounter_participants p
  join public.characters c on c.id = p.character_id and c.campaign_id = new.campaign_id
  where p.id = new.current_participant_id;
  if ch is null then return null; end if;

  for t in
    select * from public.mechanic_triggers
    where campaign_id = new.campaign_id and enabled and event_kind = 'turn_started'
    order by position, created_at
  loop
    if t.event_meter_id is not null then
      select * into mtr from public.campaign_meters where id = t.event_meter_id and enabled;
      continue when mtr.id is null
        or not (mtr.all_characters or ch = any(mtr.character_ids))
        or public.mechanics_value(mtr, ch) < coalesce(t.event_value, 0);
    end if;
    if t.effect = 'request_save' then
      perform public.mechanics_request_save(t, ch, new.id,
        coalesce(t.addon_key, t.id::text) || ':' || new.id || ':' || new.round || ':'
          || new.current_participant_id);
    else
      perform public.mechanics_apply(t, ch, 'Turn started', '{}');
    end if;
  end loop;
  return null;
end $$;

create trigger encounters_mechanics_turn_started
  after update of current_participant_id, round on public.encounters
  for each row when (
    new.status = 'active' and new.current_participant_id is not null
    and (old.current_participant_id is distinct from new.current_participant_id
         or old.round is distinct from new.round)
  )
  execute function public.mechanics_turn_started();

-- ── Bundles: keyed triggers, installed and synced ───────────────────────────

create or replace function public.install_bundle_trigger(
  p_campaign_id uuid, p_addon_id text, item jsonb, ids jsonb, p_position integer
) returns void language plpgsql security definer set search_path = '' as $$
begin
  insert into public.mechanic_triggers (campaign_id, addon_id, addon_key, event_kind,
                                        event_ability_id, event_meter_id, event_value,
                                        event_condition, effect, amount, message, target,
                                        target_meter_id, save_ability, save_dc, position)
  values (p_campaign_id, p_addon_id, item->>'key', item->>'event_kind',
          (ids->>('ability:' || (item->>'event_ability')))::uuid,
          (ids->>('meter:' || (item->>'event_meter')))::uuid, (item->>'event_value')::int,
          item->>'event_condition', item->>'effect', item->>'amount', item->>'message',
          coalesce(item->>'target', 'same'),
          (ids->>('meter:' || (item->>'target_meter')))::uuid,
          item->>'save_ability', (item->>'save_dc')::int, p_position);
end $$;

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
    new_id := public.install_bundle_meter(p_campaign_id, p_addon_id, item, 1000 + pos, '{}');
    ids := ids || jsonb_build_object('meter:' || (item->>'key'), new_id);
    pos := pos + 1;
  end loop;

  for item in select * from jsonb_array_elements(coalesce(p_bundle->'abilities', '[]'::jsonb)) loop
    new_id := public.install_bundle_ability(p_campaign_id, p_addon_id, item, ids, 1000 + pos);
    ids := ids || jsonb_build_object('ability:' || (item->>'key'), new_id);
    pos := pos + 1;
  end loop;

  for item in select * from jsonb_array_elements(coalesce(p_bundle->'triggers', '[]'::jsonb)) loop
    perform public.install_bundle_trigger(p_campaign_id, p_addon_id, item, ids, 1000 + pos);
    pos := pos + 1;
  end loop;
end $$;

create or replace function public.sync_addon_bundle(
  p_campaign_id uuid, p_addon_id text, p_bundle jsonb
)
returns void language plpgsql security definer set search_path = '' as $$
declare
  ids jsonb;
  item jsonb;
  pos integer;
  members uuid[];
  new_id uuid;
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

  -- The add-on's members: everyone on any of its rows for chosen characters.
  select coalesce(array_agg(distinct c), '{}') into members from (
    select unnest(character_ids) c from public.campaign_meters
      where campaign_id = p_campaign_id and addon_id = p_addon_id and not all_characters
    union
    select unnest(character_ids) from public.campaign_abilities
      where campaign_id = p_campaign_id and addon_id = p_addon_id and not all_characters
  ) m;
  select coalesce(max(position), 1000) + 1 into pos
    from public.campaign_meters where campaign_id = p_campaign_id;
  for item in select * from jsonb_array_elements(coalesce(p_bundle->'meters', '[]'::jsonb)) loop
    if not exists (select 1 from public.campaign_meters
                   where campaign_id = p_campaign_id and addon_id = p_addon_id
                     and addon_key = item->>'key') then
      perform public.install_bundle_meter(p_campaign_id, p_addon_id, item, pos, members);
      pos := pos + 1;
    end if;
  end loop;

  select coalesce(jsonb_object_agg('meter:' || addon_key, id), '{}'::jsonb) into ids
    from public.campaign_meters
    where campaign_id = p_campaign_id and addon_id = p_addon_id and addon_key is not null;
  select coalesce(max(position), 1000) + 1 into pos
    from public.campaign_abilities where campaign_id = p_campaign_id;
  for item in select * from jsonb_array_elements(coalesce(p_bundle->'abilities', '[]'::jsonb)) loop
    if not exists (select 1 from public.campaign_abilities
                   where campaign_id = p_campaign_id and addon_id = p_addon_id
                     and addon_key = item->>'key') then
      new_id := public.install_bundle_ability(p_campaign_id, p_addon_id, item, ids, pos);
      update public.campaign_abilities set character_ids = members
        where id = new_id and not all_characters;
      pos := pos + 1;
    end if;
  end loop;

  -- New keyed triggers too (0098); unkeyed ones came with the install.
  select coalesce(jsonb_object_agg(k, v), '{}'::jsonb) into ids from (
    select 'meter:' || addon_key k, id v from public.campaign_meters
      where campaign_id = p_campaign_id and addon_id = p_addon_id and addon_key is not null
    union all
    select 'ability:' || addon_key, id from public.campaign_abilities
      where campaign_id = p_campaign_id and addon_id = p_addon_id and addon_key is not null
  ) keyed;
  select coalesce(max(position), 1000) + 1 into pos
    from public.mechanic_triggers where campaign_id = p_campaign_id;
  for item in select * from jsonb_array_elements(coalesce(p_bundle->'triggers', '[]'::jsonb)) loop
    if item->>'key' is not null and not exists (
      select 1 from public.mechanic_triggers
      where campaign_id = p_campaign_id and addon_id = p_addon_id and addon_key = item->>'key'
    ) then
      perform public.install_bundle_trigger(p_campaign_id, p_addon_id, item, ids, pos);
      pos := pos + 1;
    end if;
  end loop;
end $$;

revoke all on function
  public.mechanics_request_save(public.mechanic_triggers, uuid, uuid, text),
  public.mechanics_turn_started(),
  public.install_bundle_trigger(uuid, text, jsonb, jsonb, integer),
  public.install_addon_bundle(uuid, text, jsonb)
  from public, anon, authenticated;
