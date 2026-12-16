-- Feeding, stopping and siring (Crimson Thirst 4c: plan crimson-thirst-addon
-- R5-R7; decisions 0082, 0083).
--   * combatants keep a size from their stat block;
--   * an ability can name an add-on effect, which the database checks when it
--     is used (writing the summary the DM reads) and runs when it applies;
--   * vampire_feeds holds a feed from approval to its end, and the victim's
--     blood if the vampire gives it;
--   * a bundle sync also adds missing meters, and new member rows take the
--     add-on's current members.

-- ── Columns ──────────────────────────────────────────────────────────────────

alter table public.encounter_participants
  add column size text
    check (size in ('Tiny', 'Small', 'Medium', 'Large', 'Huge', 'Gargantuan'));

alter table public.campaign_abilities
  add column effect text check (effect in ('feed', 'give_blood'));

-- ── Feeds ────────────────────────────────────────────────────────────────────

create table public.vampire_feeds (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns (id) on delete cascade,
  addon_id text not null,
  character_id uuid not null references public.characters (id) on delete cascade,
  participant_id uuid references public.encounter_participants (id) on delete set null,
  victim_name text not null check (length(victim_name) between 1 and 80),
  size text not null
    check (size in ('Tiny', 'Small', 'Medium', 'Large', 'Huge', 'Gargantuan')),
  cap smallint not null check (cap between 1 and 3),
  frenzied boolean not null default false,
  status text not null default 'light' check (status in ('light', 'deep', 'done')),
  blood text check (blood in ('given', 'risen', 'lived')),
  created_at timestamptz not null default now()
);

create index vampire_feeds_campaign on public.vampire_feeds (campaign_id);
create index vampire_feeds_participant on public.vampire_feeds (participant_id)
  where participant_id is not null;
create unique index vampire_feeds_one_open on public.vampire_feeds (character_id)
  where status = 'light';

alter table public.vampire_feeds enable row level security;

-- Everyone at the table sees feeds; only the functions below write them.
create policy vampire_feeds_read on public.vampire_feeds for select to authenticated
  using (public.is_campaign_member(campaign_id));

-- ── Helpers ──────────────────────────────────────────────────────────────────

-- One of an add-on's character meters, by key, when it applies to the
-- character.
create function public.feed_meter(p_campaign_id uuid, p_addon_id text, p_key text, p_character_id uuid)
returns public.campaign_meters language sql stable security definer set search_path = '' as $$
  select m.* from public.campaign_meters m
  where m.campaign_id = p_campaign_id and m.addon_id = p_addon_id and m.addon_key = p_key
    and m.scope = 'character' and m.enabled
    and (m.all_characters or p_character_id = any(m.character_ids))
$$;

create function public.feed_end_frenzy(f public.vampire_feeds)
returns void language plpgsql security definer set search_path = '' as $$
declare
  m public.campaign_meters := public.feed_meter(f.campaign_id, f.addon_id, 'frenzy', f.character_id);
begin
  if m.id is not null then
    perform public.mechanics_set(m.id, f.character_id, m.min_value, 'Fed', '{}');
  end if;
end $$;

-- The open feed, locked, if the caller may go on with it.
create function public.feed_for_update(p_feed_id uuid)
returns public.vampire_feeds language plpgsql security definer set search_path = '' as $$
declare
  f public.vampire_feeds;
begin
  select * into f from public.vampire_feeds where id = p_feed_id for update;
  if f.id is null or not (
    public.is_campaign_dm(f.campaign_id)
    or exists (select 1 from public.characters where id = f.character_id and owner_id = auth.uid())
  ) then
    raise exception 'Not your feed' using errcode = '42501';
  end if;
  if f.status <> 'light' then
    raise exception 'This feed is over' using errcode = '22023';
  end if;
  return f;
end $$;

-- ── Checking a use: the victim, and the summary the DM reads ────────────────

create function public.feed_victim(p_ability public.campaign_abilities, p_character_id uuid, p_details jsonb)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  hunger public.campaign_meters :=
    public.feed_meter(p_ability.campaign_id, p_ability.addon_id, 'hunger', p_character_id);
  p public.encounter_participants;
  victim text;
  sz text;
  cap integer;
begin
  if hunger.id is null or public.mechanics_value(hunger, p_character_id) < 1 then
    raise exception 'Nothing to feed: Hunger is 0' using errcode = '22023';
  end if;
  if p_details ? 'participant' then
    begin
      select ep.* into p from public.encounter_participants ep
        join public.encounters e on e.id = ep.encounter_id
        where ep.id = (p_details ->> 'participant')::uuid
          and e.campaign_id = p_ability.campaign_id and e.status = 'active';
    exception when invalid_text_representation then
      p := null;
    end;
    if p.id is null then
      raise exception 'That combatant isn''t in this fight' using errcode = '22023';
    end if;
    if p.character_id = p_character_id then
      raise exception 'A vampire can''t feed on themself' using errcode = '22023';
    end if;
    if p.hp_current <= 0 then
      raise exception '% is already down', coalesce(p.nickname, p.name) using errcode = '22023';
    end if;
    victim := coalesce(p.nickname, p.name);
    sz := coalesce(p.size, (select c.size from public.characters c where c.id = p.character_id),
                   p_details ->> 'size');
  else
    victim := btrim(coalesce(p_details ->> 'name', ''));
    sz := p_details ->> 'size';
  end if;
  if length(victim) not between 1 and 80 then
    raise exception 'Say who the victim is' using errcode = '22023';
  end if;
  if sz is null or sz not in ('Tiny', 'Small', 'Medium', 'Large', 'Huge', 'Gargantuan') then
    raise exception 'Pick the victim''s size' using errcode = '22023';
  end if;
  cap := case when sz in ('Tiny', 'Small') then 1 when sz = 'Medium' then 2 else 3 end;
  return jsonb_strip_nulls(jsonb_build_object(
    'participant', p.id, 'name', victim, 'size', sz,
    'summary', 'on ' || victim || ' (' || sz || ', '
      || case when cap = 1 then 'light only' else 'up to ' || cap || ' Hunger' end || ')'));
end $$;

create function public.feed_blood_target(p_character_id uuid, p_details jsonb)
returns public.vampire_feeds language plpgsql stable security definer set search_path = '' as $$
declare
  f public.vampire_feeds;
begin
  begin
    select * into f from public.vampire_feeds
      where id = (p_details ->> 'feed')::uuid and character_id = p_character_id;
  exception when invalid_text_representation then
    f := null;
  end;
  if f.id is null or f.status <> 'deep' or f.blood is not null or f.participant_id is null
     or not exists (select 1 from public.encounter_participants
                    where id = f.participant_id and hp_current = 0) then
    raise exception 'Blood can only go to a victim dying from your deep feed' using errcode = '22023';
  end if;
  return f;
end $$;

-- The details an effect ability is used with, checked, as the request keeps
-- them: what the victim is, and a summary for the DM.
create function public.mechanics_effect_details(
  p_ability public.campaign_abilities, p_character_id uuid, p_details jsonb
) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  f public.vampire_feeds;
begin
  if p_details is null or jsonb_typeof(p_details) <> 'object' then
    raise exception '% needs details', p_ability.name using errcode = '22023';
  end if;
  if p_ability.effect = 'feed' then
    return public.feed_victim(p_ability, p_character_id, p_details);
  end if;
  f := public.feed_blood_target(p_character_id, p_details);
  return jsonb_build_object('feed', f.id, 'summary', 'on ' || f.victim_name);
end $$;

-- ── Applying an effect ──────────────────────────────────────────────────────

create function public.feed_start(p_ability public.campaign_abilities, p_character_id uuid, d jsonb)
returns void language plpgsql security definer set search_path = '' as $$
declare
  hunger public.campaign_meters :=
    public.feed_meter(p_ability.campaign_id, p_ability.addon_id, 'hunger', p_character_id);
  frenzy public.campaign_meters :=
    public.feed_meter(p_ability.campaign_id, p_ability.addon_id, 'frenzy', p_character_id);
  before integer := public.mechanics_value(hunger, p_character_id);
  sz text := d ->> 'size';
  cap integer := case when sz in ('Tiny', 'Small') then 1 when sz = 'Medium' then 2 else 3 end;
  p public.encounter_participants;
  f public.vampire_feeds;
begin
  select * into p from public.encounter_participants where id = (d ->> 'participant')::uuid;
  update public.vampire_feeds set status = 'done'
    where character_id = p_character_id and status = 'light';
  insert into public.vampire_feeds (campaign_id, addon_id, character_id, participant_id,
                                    victim_name, size, cap, frenzied, status)
  values (p_ability.campaign_id, p_ability.addon_id, p_character_id, p.id, d ->> 'name', sz, cap,
          frenzy.id is not null and public.mechanics_value(frenzy, p_character_id) > frenzy.min_value,
          case when cap = 1 or before <= 1 then 'done' else 'light' end)
  returning * into f;
  perform public.mechanics_set(hunger.id, p_character_id, before - 1, 'Fed on ' || f.victim_name, '{}');
  if p.character_id is not null then
    update public.characters set exhaustion = least(6, exhaustion + 1) where id = p.character_id;
  elsif p.id is not null then
    update public.encounter_participants set exhaustion = least(6, exhaustion + 1) where id = p.id;
  end if;
  if f.status = 'done' then perform public.feed_end_frenzy(f); end if;
end $$;

create function public.mechanics_apply_effect(
  p_ability public.campaign_abilities, p_character_id uuid, p_details jsonb
) returns void language plpgsql security definer set search_path = '' as $$
declare
  d jsonb := public.mechanics_effect_details(p_ability, p_character_id, p_details);
begin
  if p_ability.effect = 'feed' then
    perform public.feed_start(p_ability, p_character_id, d);
  else
    update public.vampire_feeds set blood = 'given' where id = (d ->> 'feed')::uuid;
  end if;
end $$;

create or replace function public.mechanics_check_details(p_ability public.campaign_abilities, p_details jsonb)
returns void language plpgsql immutable set search_path = '' as $$
declare
  t jsonb := p_details -> 'transformation';
begin
  if p_ability.effect is not null then
    return; -- mechanics_effect_details checks these
  end if;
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

create or replace function public.mechanics_apply_ability(
  p_ability public.campaign_abilities, p_character_id uuid, p_details jsonb
) returns void language plpgsql security definer set search_path = '' as $$
declare
  target uuid;
  t jsonb := p_details -> 'transformation';
begin
  perform public.mechanics_require(p_ability, p_character_id);
  if p_ability.effect is not null then
    perform public.mechanics_apply_effect(p_ability, p_character_id, p_details);
    perform public.mechanics_use(p_ability, p_character_id);
    return;
  end if;
  target := public.mechanics_target(p_ability, p_character_id, p_details);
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
  details jsonb := p_details;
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
  if ab.effect is not null then
    details := public.mechanics_effect_details(ab, p_character_id, p_details);
  else
    perform public.mechanics_target(ab, p_character_id, p_details);
  end if;
  perform public.mechanics_require(ab, p_character_id);
  perform public.mechanics_check_heal(ab, p_character_id);

  if is_dm or ab.who = 'player' then
    perform public.mechanics_apply_ability(ab, p_character_id, details);
    return jsonb_build_object('status', 'applied');
  end if;
  if ab.who = 'dm' then
    raise exception 'Only the DM uses this ability' using errcode = '42501';
  end if;
  insert into public.ability_requests (campaign_id, ability_id, character_id, requested_by, details)
  values (ab.campaign_id, ab.id, p_character_id, auth.uid(), details)
  returning id into req;
  return jsonb_build_object('status', 'requested', 'request_id', req);
end $$;

-- ── After approval: deep, stop, and the blood's outcome ─────────────────────

create function public.feed_deep(p_feed_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  f public.vampire_feeds := public.feed_for_update(p_feed_id);
  hunger public.campaign_meters := public.feed_meter(f.campaign_id, f.addon_id, 'hunger', f.character_id);
  p public.encounter_participants;
begin
  if hunger.id is not null then
    perform public.mechanics_set(hunger.id, f.character_id,
      public.mechanics_value(hunger, f.character_id) - (f.cap - 1),
      'Drank deep from ' || f.victim_name, '{}');
  end if;
  select * into p from public.encounter_participants where id = f.participant_id;
  if p.character_id is not null then
    update public.characters set hp_current = 0 where id = p.character_id;
  elsif p.id is not null then
    update public.encounter_participants set hp_current = 0 where id = p.id;
  end if;
  update public.vampire_feeds set status = 'deep' where id = f.id;
  perform public.feed_end_frenzy(f);
end $$;

create function public.feed_stop(p_feed_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  f public.vampire_feeds := public.feed_for_update(p_feed_id);
begin
  if f.frenzied then
    raise exception 'A frenzied vampire can''t stop' using errcode = '22023';
  end if;
  update public.vampire_feeds set status = 'done' where id = f.id;
  perform public.feed_end_frenzy(f);
end $$;

-- Adds or removes a member with no check on who asks; callers check.
create function public.addon_member_apply(
  p_campaign_id uuid, p_addon_id text, p_character_id uuid, p_member boolean
)
returns void language plpgsql security definer set search_path = '' as $$
declare
  mtr public.campaign_meters;
begin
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

create or replace function public.set_addon_member(
  p_campaign_id uuid, p_addon_id text, p_character_id uuid, p_member boolean
)
returns void language plpgsql security definer set search_path = '' as $$
declare
  ch public.characters;
  addon public.campaign_addons;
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
  perform public.addon_member_apply(p_campaign_id, p_addon_id, p_character_id, p_member);
end $$;

-- A sired victim rises: a character joins the add-on.
create function public.feed_rise(f public.vampire_feeds)
returns void language plpgsql security definer set search_path = '' as $$
declare
  victim uuid;
begin
  update public.vampire_feeds set blood = 'risen' where id = f.id;
  select character_id into victim from public.encounter_participants where id = f.participant_id;
  if victim is not null and exists (select 1 from public.campaign_addons
      where campaign_id = f.campaign_id and addon_id = f.addon_id and enabled) then
    perform public.addon_member_apply(f.campaign_id, f.addon_id, victim, true);
  end if;
end $$;

create function public.feed_blood_outcome(p_feed_id uuid, p_died boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare
  f public.vampire_feeds;
begin
  select * into f from public.vampire_feeds where id = p_feed_id for update;
  if f.id is null or not public.is_campaign_dm(f.campaign_id) then
    raise exception 'Only the DM says what became of them' using errcode = '42501';
  end if;
  if f.blood is distinct from 'given' then
    raise exception 'They have no blood to rise by' using errcode = '22023';
  end if;
  if p_died then
    perform public.feed_rise(f);
  else
    update public.vampire_feeds set blood = 'lived' where id = f.id;
  end if;
end $$;

-- A sired character's third failed death save turns them.
create function public.feed_rise_on_death()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  f public.vampire_feeds;
begin
  for f in select vf.* from public.vampire_feeds vf
           join public.encounter_participants p on p.id = vf.participant_id
           where p.character_id = new.id and vf.blood = 'given'
           for update of vf loop
    perform public.feed_rise(f);
  end loop;
  return null;
end $$;

create trigger characters_feed_rise
  after update of death_save_failures on public.characters
  for each row when (old.death_save_failures < 3 and new.death_save_failures >= 3)
  execute function public.feed_rise_on_death();

-- ── Bundles: effects, missing meters, members of new rows ───────────────────

create function public.install_bundle_meter(
  p_campaign_id uuid, p_addon_id text, item jsonb, p_position integer, p_members uuid[]
)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  new_id uuid;
  members boolean := coalesce((item->>'members')::boolean, false);
begin
  insert into public.campaign_meters (campaign_id, addon_id, addon_key, scope, name, description,
                                      icon, color, min_value, max_value, start_value,
                                      all_characters, character_ids, position)
  values (p_campaign_id, p_addon_id, item->>'key', item->>'scope', item->>'name',
          item->>'description', item->>'icon', coalesce(item->>'color', 'indigo'),
          coalesce((item->>'min_value')::int, 0), (item->>'max_value')::int,
          coalesce((item->>'start_value')::int, 0),
          not members, case when members then p_members else '{}' end, p_position)
  returning id into new_id;
  return new_id;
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
                                         concentration, heals, effect, all_characters, position)
  values (p_campaign_id, p_addon_id, item->>'key', item->>'name', item->>'description',
          (ids->>('meter:' || (item->>'cost_meter')))::uuid, coalesce((item->>'cost_amount')::int, 0),
          coalesce(item->>'who', 'approval'), item->>'slot',
          (ids->>('meter:' || (item->>'requires_meter')))::uuid, (item->>'requires_value')::int,
          coalesce((item->>'transforms')::boolean, false),
          coalesce((item->>'targets_others')::boolean, false),
          (item->>'spell_slot')::smallint,
          coalesce((item->>'concentration')::boolean, false),
          coalesce((item->>'heals')::boolean, false),
          item->>'effect',
          not coalesce((item->>'members')::boolean, false), p_position)
  returning id into new_id;
  return new_id;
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
end $$;

-- ── Realtime ────────────────────────────────────────────────────────────────

alter table public.vampire_feeds replica identity full;

do $$
begin
  if not exists (select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'vampire_feeds') then
    alter publication supabase_realtime add table public.vampire_feeds;
  end if;
end $$;

-- ── Grants ───────────────────────────────────────────────────────────────────

revoke all on function
  public.feed_meter(uuid, text, text, uuid),
  public.feed_end_frenzy(public.vampire_feeds),
  public.feed_for_update(uuid),
  public.feed_victim(public.campaign_abilities, uuid, jsonb),
  public.feed_blood_target(uuid, jsonb),
  public.mechanics_effect_details(public.campaign_abilities, uuid, jsonb),
  public.feed_start(public.campaign_abilities, uuid, jsonb),
  public.mechanics_apply_effect(public.campaign_abilities, uuid, jsonb),
  public.addon_member_apply(uuid, text, uuid, boolean),
  public.feed_rise(public.vampire_feeds),
  public.feed_rise_on_death(),
  public.install_bundle_meter(uuid, text, jsonb, integer, uuid[])
  from public, anon, authenticated;

revoke all on function
  public.feed_deep(uuid),
  public.feed_stop(uuid),
  public.feed_blood_outcome(uuid, boolean)
  from public, anon;
grant execute on function
  public.feed_deep(uuid),
  public.feed_stop(uuid),
  public.feed_blood_outcome(uuid, boolean)
  to authenticated;
