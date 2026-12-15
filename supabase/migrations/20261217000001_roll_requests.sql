-- DM roll requests (plan campaign-mechanics-and-currency, R20–R24; decision 0042).
--
-- The DM asks one or more characters for a roll: an ability check, a saving
-- throw, a skill check or custom dice, with an optional DC that players see
-- only when the DM shows it. Each character answers once, by an app roll or
-- table dice, and the answer goes into the roll log.
--
-- Writes go only through request_roll, answer_roll_request and
-- close_roll_request: nobody writes these tables directly.

create table public.roll_requests (
  id            uuid primary key default gen_random_uuid(),
  campaign_id   uuid not null references public.campaigns (id) on delete cascade,
  encounter_id  uuid references public.encounters (id) on delete set null,
  created_by    uuid not null default auth.uid(),
  kind          text not null check (kind in ('check', 'save', 'skill', 'custom')),
  ability       text check (ability in ('strength', 'dexterity', 'constitution',
                                        'intelligence', 'wisdom', 'charisma')),
  skill         text check (char_length(skill) between 1 and 40),
  dice          text check (dice ~ '^\s*\d*d\d+([+-]\d+)?\s*$'),
  show_dc       boolean not null default false,
  advantage     text not null default 'normal'
                check (advantage in ('normal', 'advantage', 'disadvantage')),
  message       text not null default '' check (char_length(message) <= 120),
  status        text not null default 'open' check (status in ('open', 'closed', 'cancelled')),
  created_at    timestamptz not null default now(),
  check (
    (kind in ('check', 'save') and ability is not null)
    or (kind = 'skill' and skill is not null)
    or (kind = 'custom' and dice is not null)
  )
);
create index roll_requests_campaign_open on public.roll_requests (campaign_id) where status = 'open';

-- The DC lives apart so RLS can keep a hidden one from players (R23).
create table public.roll_request_dcs (
  request_id  uuid primary key references public.roll_requests (id) on delete cascade,
  dc          integer not null check (dc between 1 and 40)
);

create table public.roll_request_targets (
  id            uuid primary key default gen_random_uuid(),
  request_id    uuid not null references public.roll_requests (id) on delete cascade,
  campaign_id   uuid not null references public.campaigns (id) on delete cascade,
  character_id  uuid not null references public.characters (id) on delete cascade,
  status        text not null default 'waiting' check (status in ('waiting', 'answered')),
  face          integer,
  modifier      integer,
  total         integer,
  method        text check (method in ('app', 'table')),
  roll_id       uuid references public.dice_rolls (id) on delete set null,
  answered_at   timestamptz,
  unique (request_id, character_id)
);
create index roll_request_targets_character on public.roll_request_targets (character_id);

-- ── RLS: read only; writes go through the functions below ─────────────────

alter table public.roll_requests enable row level security;
alter table public.roll_request_dcs enable row level security;
alter table public.roll_request_targets enable row level security;

create or replace function public.owns_roll_target(p_request_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.roll_request_targets t
    join public.characters c on c.id = t.character_id
    where t.request_id = p_request_id and c.owner_id = auth.uid()
  )
$$;

create policy roll_requests_read on public.roll_requests for select to authenticated
  using (public.is_campaign_dm(campaign_id) or public.owns_roll_target(id));

create policy roll_request_dcs_read on public.roll_request_dcs for select to authenticated
  using (exists (
    select 1 from public.roll_requests r
    where r.id = request_id
      and (public.is_campaign_dm(r.campaign_id) or (r.show_dc and public.owns_roll_target(r.id)))
  ));

create policy roll_request_targets_read on public.roll_request_targets for select to authenticated
  using (
    public.is_campaign_dm(campaign_id)
    or exists (select 1 from public.characters c where c.id = character_id and c.owner_id = auth.uid())
  );

revoke all on public.roll_requests, public.roll_request_dcs, public.roll_request_targets
  from anon, authenticated;
grant select on public.roll_requests, public.roll_request_dcs, public.roll_request_targets
  to authenticated;

-- ── Functions ───────────────────────────────────────────────────────────────

-- The DM asks characters of their campaign for a roll (R20). Returns its id.
create or replace function public.request_roll(
  p_campaign_id   uuid,
  p_character_ids uuid[],
  p_kind          text,
  p_ability       text default null,
  p_skill         text default null,
  p_dice          text default null,
  p_dc            integer default null,
  p_show_dc       boolean default false,
  p_advantage     text default 'normal',
  p_message       text default '',
  p_encounter_id  uuid default null
)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  req uuid;
begin
  if not public.is_campaign_dm(p_campaign_id) then
    raise exception 'Only the DM asks for rolls' using errcode = '42501';
  end if;
  if coalesce(array_length(p_character_ids, 1), 0) = 0 or exists (
    select 1 from unnest(p_character_ids) as ids(id)
    where not exists (
      select 1 from public.characters c where c.id = ids.id and c.campaign_id = p_campaign_id
    )
  ) then
    raise exception 'Ask characters of this campaign' using errcode = '22023';
  end if;
  begin
    insert into public.roll_requests (campaign_id, encounter_id, created_by, kind, ability, skill,
                                      dice, show_dc, advantage, message)
    values (p_campaign_id, p_encounter_id, auth.uid(), p_kind, p_ability, p_skill, p_dice,
            coalesce(p_show_dc, false), coalesce(p_advantage, 'normal'), coalesce(p_message, ''))
    returning id into req;
  exception when check_violation then
    raise exception 'That roll is missing what to roll, or its dice' using errcode = '22023';
  end;
  if p_dc is not null then
    insert into public.roll_request_dcs (request_id, dc) values (req, p_dc);
  end if;
  insert into public.roll_request_targets (request_id, campaign_id, character_id)
  select req, p_campaign_id, id from unnest(p_character_ids) as ids(id)
  on conflict do nothing;
  return req;
end $$;

-- What a roll's dice can show: 1d20 for checks and saves, else the custom dice.
create or replace function public.roll_request_range(p_req public.roll_requests, out lo integer, out hi integer)
language plpgsql immutable set search_path = '' as $$
declare
  m text[];
  n integer;
begin
  if p_req.kind <> 'custom' then lo := 1; hi := 20; return; end if;
  m := regexp_match(p_req.dice, '^\s*(\d*)d(\d+)');
  n := coalesce(nullif(m[1], '')::integer, 1);
  lo := n;
  hi := n * m[2]::integer;
end $$;

-- A character's owner answers once, while the request is open (R22, R24).
-- p_natural is what the dice showed; p_modifier is the sheet's bonus.
create or replace function public.answer_roll_request(
  p_target_id uuid,
  p_natural   integer,
  p_modifier  integer,
  p_method    text
)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  t public.roll_request_targets;
  r public.roll_requests;
  ch public.characters;
  rng record;
  v_total integer;
  label text;
  rid uuid;
begin
  select * into t from public.roll_request_targets where id = p_target_id for update;
  select * into ch from public.characters where id = t.character_id;
  if t.id is null or ch.owner_id is distinct from auth.uid() then
    raise exception 'Only the character''s player answers' using errcode = '42501';
  end if;
  select * into r from public.roll_requests where id = t.request_id;
  if t.status <> 'waiting' or r.status <> 'open' then
    raise exception 'This roll was already answered or closed' using errcode = '40001';
  end if;
  if p_method not in ('app', 'table') then
    raise exception 'Answer with the app or table dice' using errcode = '22023';
  end if;
  select * into rng from public.roll_request_range(r);
  if p_natural is null or p_natural < rng.lo or p_natural > rng.hi then
    raise exception 'The dice can''t show %', p_natural using errcode = '22023';
  end if;
  v_total := p_natural + coalesce(p_modifier, 0);
  label := case r.kind
    when 'check' then initcap(left(r.ability, 3)) || ' Check'
    when 'save' then initcap(left(r.ability, 3)) || ' Save'
    when 'skill' then r.skill || ' Check'
    else trim(r.dice) end;
  insert into public.dice_rolls (campaign_id, encounter_id, user_id, character_id, character_name,
                                 rolled_by_dm, dice_type, result, modifier, total, roll_type, context)
  values (r.campaign_id, r.encounter_id, auth.uid(), ch.id, ch.name, false,
          case when r.kind = 'custom' then trim(r.dice) else 'd20' end,
          p_natural, coalesce(p_modifier, 0), v_total, label,
          jsonb_build_object('kind', 'roll_request', 'requestId', r.id, 'method', p_method,
                             'advantage', r.advantage = 'advantage',
                             'disadvantage', r.advantage = 'disadvantage'))
  returning id into rid;
  update public.roll_request_targets
  set status = 'answered', face = p_natural, modifier = coalesce(p_modifier, 0),
      total = v_total, method = p_method, roll_id = rid, answered_at = now()
  where id = t.id;
  return jsonb_build_object('total', v_total);
end $$;

-- The DM closes a request, or cancels it (R23).
create or replace function public.close_roll_request(p_request_id uuid, p_cancel boolean default false)
returns void language plpgsql security definer set search_path = '' as $$
declare
  camp uuid;
begin
  select campaign_id into camp from public.roll_requests where id = p_request_id;
  if camp is null or not public.is_campaign_dm(camp) then
    raise exception 'Only the DM closes a request' using errcode = '42501';
  end if;
  update public.roll_requests
  set status = case when p_cancel then 'cancelled' else 'closed' end
  where id = p_request_id and status = 'open';
end $$;

revoke all on function public.request_roll(uuid, uuid[], text, text, text, text, integer, boolean, text, text, uuid),
  public.answer_roll_request(uuid, integer, integer, text),
  public.close_roll_request(uuid, boolean) from public, anon;
grant execute on function public.request_roll(uuid, uuid[], text, text, text, text, integer, boolean, text, text, uuid),
  public.answer_roll_request(uuid, integer, integer, text),
  public.close_roll_request(uuid, boolean) to authenticated;
revoke all on function public.roll_request_range(public.roll_requests) from public, anon, authenticated;
revoke all on function public.owns_roll_target(uuid) from public, anon;
grant execute on function public.owns_roll_target(uuid) to authenticated;

-- ── Realtime ────────────────────────────────────────────────────────────────

alter table public.roll_requests replica identity full;
alter table public.roll_request_targets replica identity full;

do $$
declare t text;
begin
  foreach t in array array['roll_requests', 'roll_request_targets'] loop
    if not exists (select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;
