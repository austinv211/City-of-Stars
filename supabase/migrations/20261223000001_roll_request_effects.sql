-- Roll requests that carry what a failure does, and a key that sends them
-- once (Crimson Thirst R3, R4; decision 0081).
--
-- on_fail {meter_id, value}: when a target's total is under the DC, the
-- answer sets that character meter for the target, in the same transaction,
-- so no client is trusted to apply it. request_key: asking again with a key
-- the campaign already used returns that request, so several DM screens
-- send a turn's frenzy check once.

alter table public.roll_requests
  add column on_fail jsonb,
  add column request_key text check (char_length(request_key) between 1 and 120);

create unique index roll_requests_key on public.roll_requests (campaign_id, request_key)
  where request_key is not null;

drop function public.request_roll(uuid, uuid[], text, text, text, text, integer, boolean, text, text, uuid);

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
  p_encounter_id  uuid default null,
  p_on_fail       jsonb default null,
  p_key           text default null
)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  req uuid;
begin
  if not public.is_campaign_dm(p_campaign_id) then
    raise exception 'Only the DM asks for rolls' using errcode = '42501';
  end if;
  if p_key is not null then
    select id into req from public.roll_requests
    where campaign_id = p_campaign_id and request_key = p_key;
    if req is not null then return req; end if;
  end if;
  if coalesce(array_length(p_character_ids, 1), 0) = 0 or exists (
    select 1 from unnest(p_character_ids) as ids(id)
    where not exists (
      select 1 from public.characters c where c.id = ids.id and c.campaign_id = p_campaign_id
    )
  ) then
    raise exception 'Ask characters of this campaign' using errcode = '22023';
  end if;
  if p_on_fail is not null and (
    p_dc is null
    or jsonb_typeof(p_on_fail -> 'value') is distinct from 'number'
    or not exists (
      select 1 from public.campaign_meters m
      where m.id::text = p_on_fail ->> 'meter_id'
        and m.campaign_id = p_campaign_id and m.scope = 'character'
    )
  ) then
    raise exception 'A failure''s effect needs a DC and a character meter of this campaign'
      using errcode = '22023';
  end if;
  begin
    insert into public.roll_requests (campaign_id, encounter_id, created_by, kind, ability, skill,
                                      dice, show_dc, advantage, message, on_fail, request_key)
    values (p_campaign_id, p_encounter_id, auth.uid(), p_kind, p_ability, p_skill, p_dice,
            coalesce(p_show_dc, false), coalesce(p_advantage, 'normal'), coalesce(p_message, ''),
            p_on_fail, p_key)
    returning id into req;
  exception
    when check_violation then
      raise exception 'That roll is missing what to roll, or its dice' using errcode = '22023';
    when unique_violation then
      -- Another DM screen sent the same key a moment ago.
      select id into req from public.roll_requests
      where campaign_id = p_campaign_id and request_key = p_key;
      return req;
  end;
  if p_dc is not null then
    insert into public.roll_request_dcs (request_id, dc) values (req, p_dc);
  end if;
  insert into public.roll_request_targets (request_id, campaign_id, character_id)
  select req, p_campaign_id, id from unnest(p_character_ids) as ids(id)
  on conflict do nothing;
  return req;
end $$;

-- As before, plus the failure's effect (R4).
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
  v_dc integer;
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

  select dc into v_dc from public.roll_request_dcs where request_id = r.id;
  if r.on_fail is not null and v_dc is not null and v_total < v_dc then
    -- Only while the meter is on and still applies to this character.
    perform public.mechanics_set(m.id, ch.id, (r.on_fail ->> 'value')::integer,
                                 'Failed ' || label, '{}')
    from public.campaign_meters m
    where m.id::text = r.on_fail ->> 'meter_id' and m.enabled
      and (m.all_characters or ch.id = any(m.character_ids));
  end if;
  return jsonb_build_object('total', v_total);
end $$;

revoke all on function public.request_roll(uuid, uuid[], text, text, text, text, integer, boolean, text, text, uuid, jsonb, text)
  from public, anon;
grant execute on function public.request_roll(uuid, uuid[], text, text, text, text, integer, boolean, text, text, uuid, jsonb, text)
  to authenticated;
