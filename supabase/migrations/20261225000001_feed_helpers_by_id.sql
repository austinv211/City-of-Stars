-- Feeding's two inner helpers took a whole vampire_feeds row as their only
-- argument, which PostgREST reads as computed columns of vampire_feeds: the
-- generated types grew `feed_end_frenzy` and `feed_rise` on every feed row.
-- They now take the feed's id. Behaviour is unchanged; both stay internal.

create function public.feed_end_frenzy(p_feed_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  f public.vampire_feeds;
  m public.campaign_meters;
begin
  select * into f from public.vampire_feeds where id = p_feed_id;
  m := public.feed_meter(f.campaign_id, f.addon_id, 'frenzy', f.character_id);
  if m.id is not null then
    perform public.mechanics_set(m.id, f.character_id, m.min_value, 'Fed', '{}');
  end if;
end $$;

create function public.feed_rise(p_feed_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  f public.vampire_feeds;
  victim uuid;
begin
  update public.vampire_feeds set blood = 'risen' where id = p_feed_id returning * into f;
  select character_id into victim from public.encounter_participants where id = f.participant_id;
  if victim is not null and exists (select 1 from public.campaign_addons
      where campaign_id = f.campaign_id and addon_id = f.addon_id and enabled) then
    perform public.addon_member_apply(f.campaign_id, f.addon_id, victim, true);
  end if;
end $$;

create or replace function public.feed_start(p_ability public.campaign_abilities, p_character_id uuid, d jsonb)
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
  if f.status = 'done' then perform public.feed_end_frenzy(f.id); end if;
end $$;

create or replace function public.feed_deep(p_feed_id uuid)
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
  perform public.feed_end_frenzy(f.id);
end $$;

create or replace function public.feed_stop(p_feed_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  f public.vampire_feeds := public.feed_for_update(p_feed_id);
begin
  if f.frenzied then
    raise exception 'A frenzied vampire can''t stop' using errcode = '22023';
  end if;
  update public.vampire_feeds set status = 'done' where id = f.id;
  perform public.feed_end_frenzy(f.id);
end $$;

create or replace function public.feed_blood_outcome(p_feed_id uuid, p_died boolean)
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
    perform public.feed_rise(f.id);
  else
    update public.vampire_feeds set blood = 'lived' where id = f.id;
  end if;
end $$;

create or replace function public.feed_rise_on_death()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  f public.vampire_feeds;
begin
  for f in select vf.* from public.vampire_feeds vf
           join public.encounter_participants p on p.id = vf.participant_id
           where p.character_id = new.id and vf.blood = 'given'
           for update of vf loop
    perform public.feed_rise(f.id);
  end loop;
  return null;
end $$;

drop function public.feed_end_frenzy(public.vampire_feeds);
drop function public.feed_rise(public.vampire_feeds);

revoke all on function public.feed_end_frenzy(uuid), public.feed_rise(uuid)
  from public, anon, authenticated;
