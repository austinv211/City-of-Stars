-- Campaign mechanics (decisions 0026, 0035, 0036, 0039).
--
-- Meters (party or character), abilities and triggers are campaign data.
-- Only the DM writes definitions. Values change only through the functions
-- at the bottom, which apply costs, run triggers and log each change in one
-- transaction; nobody writes meter_values directly.

-- ── Definitions ─────────────────────────────────────────────────────────────

create table public.campaign_meters (
  id           uuid primary key default gen_random_uuid(),
  campaign_id  uuid not null references public.campaigns(id) on delete cascade,
  scope        text not null check (scope in ('party', 'character')),
  name         text not null check (length(trim(name)) between 1 and 60),
  description  text check (length(description) <= 200),
  icon         text,
  color        text not null default 'indigo'
               check (color in ('indigo','rose','copper','gold','moss','teal','steel','slate')),
  min_value    integer not null default 0,
  max_value    integer not null,
  start_value  integer not null default 0,
  enabled      boolean not null default true,
  position     integer not null default 0,
  created_at   timestamptz not null default now(),
  constraint campaign_meters_range check (
    min_value < max_value and start_value between min_value and max_value
  )
);
create index campaign_meters_campaign on public.campaign_meters (campaign_id, position);

create table public.campaign_abilities (
  id              uuid primary key default gen_random_uuid(),
  campaign_id     uuid not null references public.campaigns(id) on delete cascade,
  name            text not null check (length(trim(name)) between 1 and 60),
  description     text check (length(description) <= 500),
  cost_meter_id   uuid references public.campaign_meters(id) on delete set null,
  cost_amount     integer not null default 0 check (cost_amount >= 0),
  who             text not null default 'approval' check (who in ('dm', 'approval', 'player')),
  slot            text check (slot in ('action', 'bonus', 'reaction', 'free')),
  all_characters  boolean not null default true,
  character_ids   uuid[] not null default '{}',
  enabled         boolean not null default true,
  position        integer not null default 0,
  created_at      timestamptz not null default now()
);
create index campaign_abilities_campaign on public.campaign_abilities (campaign_id, position);

-- "When <event>, <effect> <target>." Amounts are dice notation: 2, 1d6, 1d4+1.
create table public.mechanic_triggers (
  id                uuid primary key default gen_random_uuid(),
  campaign_id       uuid not null references public.campaigns(id) on delete cascade,
  event_kind        text not null check (event_kind in ('ability_used', 'meter_reaches', 'short_rest', 'long_rest')),
  event_ability_id  uuid references public.campaign_abilities(id) on delete cascade,
  event_meter_id    uuid references public.campaign_meters(id) on delete cascade,
  event_value       integer,
  effect            text not null check (effect in ('add', 'subtract', 'reset_min', 'reset_max', 'notify')),
  amount            text check (amount ~ '^\s*(\d+|\d*d\d+([+-]\d+)?)\s*$'),
  message           text check (length(message) <= 120),
  target            text not null default 'same' check (target in ('same', 'party', 'all')),
  target_meter_id   uuid references public.campaign_meters(id) on delete cascade,
  enabled           boolean not null default true,
  position          integer not null default 0,
  created_at        timestamptz not null default now(),
  constraint mechanic_triggers_shape check (
    (event_kind <> 'meter_reaches' or (event_meter_id is not null and event_value is not null))
    and (effect <> 'notify' or message is not null)
    and (effect = 'notify' or target_meter_id is not null)
    and (effect not in ('add', 'subtract') or amount is not null)
  )
);
create index mechanic_triggers_campaign on public.mechanic_triggers (campaign_id, event_kind);

-- ── Values, requests, logs ──────────────────────────────────────────────────

-- One row per character meter per character; character_id is null for a
-- party meter's single value.
create table public.meter_values (
  id            uuid primary key default gen_random_uuid(),
  meter_id      uuid not null references public.campaign_meters(id) on delete cascade,
  character_id  uuid references public.characters(id) on delete cascade,
  value         integer not null,
  notes         text check (length(notes) <= 2000),
  updated_at    timestamptz not null default now(),
  constraint meter_values_one unique nulls not distinct (meter_id, character_id)
);
-- Realtime sends the whole row on change, so clients filtering by meter or
-- character see deletes too.
alter table public.meter_values replica identity full;

create table public.ability_requests (
  id            uuid primary key default gen_random_uuid(),
  campaign_id   uuid not null references public.campaigns(id) on delete cascade,
  ability_id    uuid not null references public.campaign_abilities(id) on delete cascade,
  character_id  uuid not null references public.characters(id) on delete cascade,
  requested_by  uuid not null references auth.users(id),
  status        text not null default 'open' check (status in ('open', 'approved', 'declined')),
  created_at    timestamptz not null default now(),
  answered_at   timestamptz,
  answered_by   uuid references auth.users(id)
);
create index ability_requests_open on public.ability_requests (campaign_id) where status = 'open';

create table public.campaign_log (
  id          uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns(id) on delete cascade,
  meter_id    uuid references public.campaign_meters(id) on delete set null,
  meter_name  text not null,
  old_value   integer not null,
  new_value   integer not null,
  cause       text not null,
  changed_by  uuid references auth.users(id),
  changed_at  timestamptz not null default now()
);
create index campaign_log_campaign on public.campaign_log (campaign_id, changed_at desc);

-- What triggers tell the DM ("loses control for 1 turn…").
create table public.mechanic_notices (
  id            uuid primary key default gen_random_uuid(),
  campaign_id   uuid not null references public.campaigns(id) on delete cascade,
  character_id  uuid references public.characters(id) on delete cascade,
  message       text not null,
  seen          boolean not null default false,
  created_at    timestamptz not null default now()
);
create index mechanic_notices_unseen on public.mechanic_notices (campaign_id) where not seen;

alter table public.character_audit_log add column if not exists cause text;

-- ── RLS ─────────────────────────────────────────────────────────────────────

alter table public.campaign_meters    enable row level security;
alter table public.campaign_abilities enable row level security;
alter table public.mechanic_triggers  enable row level security;
alter table public.meter_values       enable row level security;
alter table public.ability_requests   enable row level security;
alter table public.campaign_log       enable row level security;
alter table public.mechanic_notices   enable row level security;

-- Members read what's turned on; the DM reads and writes everything.
create policy campaign_meters_read on public.campaign_meters for select to authenticated
  using (public.is_campaign_dm(campaign_id) or (enabled and public.is_campaign_member(campaign_id)));
create policy campaign_meters_dm_write on public.campaign_meters for all to authenticated
  using (public.is_campaign_dm(campaign_id)) with check (public.is_campaign_dm(campaign_id));

create policy campaign_abilities_read on public.campaign_abilities for select to authenticated
  using (public.is_campaign_dm(campaign_id) or (enabled and public.is_campaign_member(campaign_id)));
create policy campaign_abilities_dm_write on public.campaign_abilities for all to authenticated
  using (public.is_campaign_dm(campaign_id)) with check (public.is_campaign_dm(campaign_id));

create policy mechanic_triggers_dm on public.mechanic_triggers for all to authenticated
  using (public.is_campaign_dm(campaign_id)) with check (public.is_campaign_dm(campaign_id));

-- Values are read through their meter; no one writes them directly.
create policy meter_values_read on public.meter_values for select to authenticated
  using (exists (select 1 from public.campaign_meters m where m.id = meter_id));

create policy ability_requests_read on public.ability_requests for select to authenticated
  using (
    public.is_campaign_dm(campaign_id)
    or exists (select 1 from public.characters c where c.id = character_id and c.owner_id = auth.uid())
  );

create policy campaign_log_dm_read on public.campaign_log for select to authenticated
  using (public.is_campaign_dm(campaign_id));

create policy mechanic_notices_dm on public.mechanic_notices for select to authenticated
  using (public.is_campaign_dm(campaign_id));
create policy mechanic_notices_dm_seen on public.mechanic_notices for update to authenticated
  using (public.is_campaign_dm(campaign_id)) with check (public.is_campaign_dm(campaign_id));

grant select, insert, update, delete on public.campaign_meters, public.campaign_abilities,
  public.mechanic_triggers to authenticated;
grant select on public.meter_values, public.ability_requests, public.campaign_log to authenticated;
grant select, update on public.mechanic_notices to authenticated;
revoke all on public.campaign_meters, public.campaign_abilities, public.mechanic_triggers,
  public.meter_values, public.ability_requests, public.campaign_log, public.mechanic_notices from anon;

-- ── Engine (internal) ───────────────────────────────────────────────────────

-- Rolls dice notation: "2" → 2, "1d6" → 1..6, "1d4+1" → 2..5.
create or replace function public.mechanics_roll(p_amount text)
returns integer language plpgsql volatile set search_path = '' as $$
declare
  m text[];
  n integer;
  total integer := 0;
begin
  if p_amount ~ '^\s*\d+\s*$' then return trim(p_amount)::integer; end if;
  m := regexp_match(p_amount, '^\s*(\d*)d(\d+)([+-]\d+)?\s*$');
  if m is null then raise exception 'not dice: %', p_amount using errcode = '22023'; end if;
  n := coalesce(nullif(m[1], '')::integer, 1);
  for i in 1..least(n, 100) loop
    total := total + 1 + floor(random() * m[2]::integer)::integer;
  end loop;
  return total + coalesce(m[3]::integer, 0);
end $$;

create or replace function public.mechanics_value(p_meter public.campaign_meters, p_character_id uuid)
returns integer language sql stable set search_path = '' as $$
  select coalesce(
    (select v.value from public.meter_values v
      where v.meter_id = p_meter.id and v.character_id is not distinct from p_character_id),
    p_meter.start_value)
$$;

-- Sets one value (clamped), logs it, then runs "reaches" triggers that the
-- change crosses into. p_fired carries the triggers already run for this
-- event, so a chain fires each trigger at most once.
create or replace function public.mechanics_set(
  p_meter_id uuid, p_character_id uuid, p_value integer, p_cause text, p_fired uuid[]
) returns uuid[] language plpgsql security definer set search_path = '' as $$
declare
  mtr public.campaign_meters;
  old_v integer;
  new_v integer;
  ch uuid := case when p_character_id is null then null else p_character_id end;
begin
  select * into mtr from public.campaign_meters where id = p_meter_id;
  if mtr.scope = 'party' then ch := null; end if;
  old_v := public.mechanics_value(mtr, ch);
  new_v := greatest(mtr.min_value, least(mtr.max_value, p_value));
  if new_v = old_v then return p_fired; end if;

  insert into public.meter_values (meter_id, character_id, value, updated_at)
  values (mtr.id, ch, new_v, now())
  on conflict on constraint meter_values_one
  do update set value = excluded.value, updated_at = now();

  if ch is null then
    insert into public.campaign_log (campaign_id, meter_id, meter_name, old_value, new_value, cause, changed_by)
    values (mtr.campaign_id, mtr.id, mtr.name, old_v, new_v, p_cause, auth.uid());
  else
    insert into public.character_audit_log (character_id, changed_by, field_name, old_value, new_value, cause)
    values (ch, coalesce(auth.uid(), (select created_by from public.campaigns where id = mtr.campaign_id)),
            mtr.name, old_v::text, new_v::text, p_cause);
  end if;

  return public.mechanics_fire(
    mtr.campaign_id, 'meter_reaches', null, mtr.id, old_v, new_v, ch, p_fired);
end $$;

-- Runs the campaign's enabled triggers for one event.
create or replace function public.mechanics_fire(
  p_campaign_id uuid, p_event text, p_ability_id uuid, p_meter_id uuid,
  p_old integer, p_new integer, p_character_id uuid, p_fired uuid[]
) returns uuid[] language plpgsql security definer set search_path = '' as $$
declare
  t public.mechanic_triggers;
  fired uuid[] := p_fired;
  cause text;
begin
  for t in
    select * from public.mechanic_triggers
    where campaign_id = p_campaign_id and enabled and event_kind = p_event
      and (p_event <> 'ability_used' or event_ability_id is null or event_ability_id = p_ability_id)
      and (p_event <> 'meter_reaches' or (event_meter_id = p_meter_id
           and p_old < event_value and p_new >= event_value))
    order by position, created_at
  loop
    continue when t.id = any(fired);
    fired := fired || t.id;
    cause := case p_event when 'short_rest' then 'Short rest' when 'long_rest' then 'Long rest' else 'Trigger' end;
    fired := public.mechanics_apply(t, p_character_id, cause, fired);
  end loop;
  return fired;
end $$;

-- Applies one trigger's effect to its target.
create or replace function public.mechanics_apply(
  t public.mechanic_triggers, p_character_id uuid, p_cause text, p_fired uuid[]
) returns uuid[] language plpgsql security definer set search_path = '' as $$
declare
  mtr public.campaign_meters;
  fired uuid[] := p_fired;
  who uuid;
  who_name text;
begin
  if t.effect = 'notify' then
    select name into who_name from public.characters where id = p_character_id;
    insert into public.mechanic_notices (campaign_id, character_id, message)
    values (t.campaign_id, p_character_id,
            case when who_name is null then t.message else who_name || ' ' || t.message end);
    return fired;
  end if;

  select * into mtr from public.campaign_meters where id = t.target_meter_id and enabled;
  if mtr.id is null then return fired; end if;

  for who in
    select case when mtr.scope = 'party' then null::uuid else c end
    from unnest(case
      when mtr.scope = 'party' then array[null::uuid]
      when t.target = 'all' then array(select id from public.characters where campaign_id = t.campaign_id)
      else array[p_character_id] end) c
  loop
    continue when mtr.scope = 'character' and who is null;
    fired := public.mechanics_set(mtr.id, who,
      case t.effect
        when 'add' then public.mechanics_value(mtr, who) + public.mechanics_roll(t.amount)
        when 'subtract' then public.mechanics_value(mtr, who) - public.mechanics_roll(t.amount)
        when 'reset_min' then mtr.min_value
        else mtr.max_value end,
      p_cause, fired);
  end loop;
  return fired;
end $$;

-- Applies an ability's cost and runs its triggers. Callers check who may.
create or replace function public.mechanics_use(p_ability public.campaign_abilities, p_character_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  mtr public.campaign_meters;
  fired uuid[] := '{}';
  cause text := 'Ability: ' || p_ability.name;
begin
  if p_ability.cost_meter_id is not null and p_ability.cost_amount > 0 then
    select * into mtr from public.campaign_meters where id = p_ability.cost_meter_id;
    fired := public.mechanics_set(mtr.id, p_character_id,
      public.mechanics_value(mtr, case when mtr.scope = 'party' then null else p_character_id end)
        + p_ability.cost_amount,
      cause, fired);
  end if;
  perform public.mechanics_fire(p_ability.campaign_id, 'ability_used', p_ability.id, null,
    null, null, p_character_id, fired);
end $$;

-- ── Public functions ────────────────────────────────────────────────────────

-- The DM sets a value by hand (clamped) and, for character meters, notes.
create or replace function public.set_meter_value(
  p_meter_id uuid, p_value integer, p_character_id uuid default null, p_notes text default null
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  mtr public.campaign_meters;
begin
  select * into mtr from public.campaign_meters where id = p_meter_id;
  if mtr.id is null or not public.is_campaign_dm(mtr.campaign_id) then
    raise exception 'Only the DM sets meter values' using errcode = '42501';
  end if;
  if mtr.scope = 'character' and not exists (
    select 1 from public.characters where id = p_character_id and campaign_id = mtr.campaign_id
  ) then
    raise exception 'Character is not in this campaign' using errcode = '22023';
  end if;
  perform public.mechanics_set(mtr.id, p_character_id, p_value, 'DM', '{}');
  if p_notes is not null and mtr.scope = 'character' then
    insert into public.meter_values (meter_id, character_id, value, notes)
    values (mtr.id, p_character_id, public.mechanics_value(mtr, p_character_id), p_notes)
    on conflict on constraint meter_values_one do update set notes = excluded.notes;
  end if;
  return jsonb_build_object('value', public.mechanics_value(mtr,
    case when mtr.scope = 'party' then null else p_character_id end));
end $$;

-- Uses an ability: applied now for the DM or a "player" ability, or a
-- request the DM answers for an "approval" ability.
create or replace function public.use_ability(p_ability_id uuid, p_character_id uuid)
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

  if is_dm or ab.who = 'player' then
    perform public.mechanics_use(ab, p_character_id);
    return jsonb_build_object('status', 'applied');
  end if;
  if ab.who = 'dm' then
    raise exception 'Only the DM uses this ability' using errcode = '42501';
  end if;
  insert into public.ability_requests (campaign_id, ability_id, character_id, requested_by)
  values (ab.campaign_id, ab.id, p_character_id, auth.uid())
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
  update public.ability_requests
  set status = case when p_approve then 'approved' else 'declined' end,
      answered_at = now(), answered_by = auth.uid()
  where id = r.id;
  if p_approve then
    select * into ab from public.campaign_abilities where id = r.ability_id;
    perform public.mechanics_use(ab, r.character_id);
  end if;
  return jsonb_build_object('status', case when p_approve then 'approved' else 'declined' end);
end $$;

-- Runs a character's rest triggers. The owner or the DM.
create or replace function public.rest_mechanics(p_character_id uuid, p_kind text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  camp uuid;
begin
  if p_kind not in ('short', 'long') then
    raise exception 'Rest is short or long' using errcode = '22023';
  end if;
  select campaign_id into camp from public.characters
  where id = p_character_id and (owner_id = auth.uid() or public.is_campaign_dm(campaign_id));
  if camp is null then
    raise exception 'Not your character' using errcode = '42501';
  end if;
  perform public.mechanics_fire(camp, p_kind || '_rest', null, null, null, null, p_character_id, '{}');
  return jsonb_build_object('status', 'rested');
end $$;

revoke all on function public.mechanics_roll(text), public.mechanics_value(public.campaign_meters, uuid),
  public.mechanics_set(uuid, uuid, integer, text, uuid[]),
  public.mechanics_fire(uuid, text, uuid, uuid, integer, integer, uuid, uuid[]),
  public.mechanics_apply(public.mechanic_triggers, uuid, text, uuid[]),
  public.mechanics_use(public.campaign_abilities, uuid) from public, anon, authenticated;
revoke all on function public.set_meter_value(uuid, integer, uuid, text), public.use_ability(uuid, uuid),
  public.answer_ability_request(uuid, boolean), public.rest_mechanics(uuid, text) from public, anon;
grant execute on function public.set_meter_value(uuid, integer, uuid, text), public.use_ability(uuid, uuid),
  public.answer_ability_request(uuid, boolean), public.rest_mechanics(uuid, text) to authenticated;

-- ── Live changes players can't see ─────────────────────────────────────────

-- Realtime doesn't tell a player about a row their RLS now hides, so turning
-- a meter or ability off would never leave their screen (R6). Every change
-- bumps a timestamp on the campaign row, which every member can see.
alter table public.campaigns add column if not exists mechanics_changed_at timestamptz;

create or replace function public.touch_campaign_mechanics()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  update public.campaigns set mechanics_changed_at = now()
  where id = coalesce(new.campaign_id, old.campaign_id);
  return null;
end $$;

create trigger campaign_meters_touch after insert or update or delete on public.campaign_meters
  for each row execute function public.touch_campaign_mechanics();
create trigger campaign_abilities_touch after insert or update or delete on public.campaign_abilities
  for each row execute function public.touch_campaign_mechanics();

-- ── Realtime ────────────────────────────────────────────────────────────────

do $$
declare t text;
begin
  foreach t in array array['campaign_meters', 'campaign_abilities', 'meter_values',
                           'ability_requests', 'mechanic_notices'] loop
    if not exists (select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;
