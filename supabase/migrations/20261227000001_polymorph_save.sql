-- Polymorph the DM casts (plan polymorph-dm-cast; decision 0092).
--
-- A roll request's fail effect (decision 0081) may now be a form as well as
-- a meter: {"transformation": {"kind": "polymorph", "form", "hp"}}. On a
-- failed answer the database sets the target's form and Temporary Hit Points
-- in the same transaction, with no caster: nobody's slot or concentration is
-- spent. And any Polymorph that ends takes its Temporary Hit Points, with or
-- without a caster (decision 0069 only did this when there was one).

-- What a failure may do: set a character meter of the campaign, or turn the
-- target into a Polymorph's Beast. Either needs a DC.
create function public.roll_request_check_effect(p_campaign_id uuid, p_dc integer, p_on_fail jsonb)
returns void language plpgsql stable security definer set search_path = '' as $$
declare
  t jsonb := p_on_fail -> 'transformation';
begin
  if p_dc is null then
    raise exception 'A failure''s effect needs a DC' using errcode = '22023';
  end if;
  if t is not null then
    if jsonb_typeof(t) <> 'object'
       or t ->> 'kind' is distinct from 'polymorph'
       or length(coalesce(t ->> 'form', '')) not between 1 and 80
       or coalesce(t ->> 'hp', '') !~ '^[1-9][0-9]{0,2}$' then
      raise exception 'A failure''s form must be a Polymorph''s Beast and its HP'
        using errcode = '22023';
    end if;
    return;
  end if;
  if jsonb_typeof(p_on_fail -> 'value') is distinct from 'number'
     or not exists (
       select 1 from public.campaign_meters m
       where m.id::text = p_on_fail ->> 'meter_id'
         and m.campaign_id = p_campaign_id and m.scope = 'character'
     ) then
    raise exception 'A failure''s effect needs a DC and a character meter of this campaign'
      using errcode = '22023';
  end if;
end $$;

-- Applies a failed answer's effect to the character who answered.
create function public.roll_request_apply_effect(
  r public.roll_requests, p_character_id uuid, p_label text
)
returns void language plpgsql security definer set search_path = '' as $$
declare
  t jsonb := r.on_fail -> 'transformation';
begin
  if t is not null then
    update public.characters
    set transformation = jsonb_build_object(
          'kind', 'polymorph', 'form', t ->> 'form', 'started_at', now(), 'by', r.created_by),
        hp_temp = (t ->> 'hp')::int
    where id = p_character_id;
    return;
  end if;
  -- Only while the meter is on and still applies to this character.
  perform public.mechanics_set(m.id, p_character_id, (r.on_fail ->> 'value')::integer,
                               'Failed ' || p_label, '{}')
  from public.campaign_meters m
  where m.id::text = r.on_fail ->> 'meter_id' and m.enabled
    and (m.all_characters or p_character_id = any(m.character_ids));
end $$;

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
  if p_on_fail is not null then
    perform public.roll_request_check_effect(p_campaign_id, p_dc, p_on_fail);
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

-- As before; the effect is applied by roll_request_apply_effect.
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
    perform public.roll_request_apply_effect(r, ch.id, label);
  end if;
  return jsonb_build_object('total', v_total);
end $$;

-- As decision 0069's, except that any Polymorph that ends takes its
-- Temporary Hit Points, not only one with a caster.
create or replace function public.end_cast_form()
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
  -- Its Temporary Hit Points go with it, unless the new form brought its
  -- own: Wild Shape's, or a new Polymorph's Beast.
  if old.transformation ->> 'kind' = 'polymorph'
     and new.transformation is distinct from old.transformation
     and new.transformation ->> 'kind' is distinct from 'wild_shape'
     and new.transformation ->> 'kind' is distinct from 'polymorph' then
    new.hp_temp := 0;
  end if;
  if old.transformation ->> 'caster' is not null
     and new.transformation is distinct from old.transformation
     and old.transformation ->> 'caster' = new.id::text
     and new.concentrating_on = old.transformation ->> 'spell' then
    new.concentrating_on := null;
  end if;
  return new;
end $$;

revoke all on function public.roll_request_check_effect(uuid, integer, jsonb),
  public.roll_request_apply_effect(public.roll_requests, uuid, text)
  from public, anon, authenticated;
