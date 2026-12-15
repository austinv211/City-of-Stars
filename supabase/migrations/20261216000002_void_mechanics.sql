-- The City of Stars Void as campaign mechanics (R10; decisions 0027, 0035).
--
-- setup_void_mechanics builds the Void for one campaign from its old
-- columns: the two Indigo meters with current values and notes, the ten
-- Powers of the Void (DM approval), and the triggers between them. It does
-- nothing if the campaign already has a "Will of the Void" meter. The old
-- columns stay, unread, for one release.

create or replace function public.setup_void_mechanics(p_campaign_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  will uuid;
  align uuid;
  wrap uuid;
  p record;
begin
  if exists (select 1 from public.campaign_meters
             where campaign_id = p_campaign_id and name = 'Will of the Void') then
    return;
  end if;

  insert into public.campaign_meters
    (campaign_id, scope, name, description, icon, color, min_value, max_value, start_value, position)
  values
    (p_campaign_id, 'party', 'Void Alignment',
     'How far the city has slipped into the Void. At 10 the Void encounter begins.',
     'orbit', 'indigo', 0, 10, 0, 0)
  returning id into align;

  insert into public.campaign_meters
    (campaign_id, scope, name, description, icon, color, min_value, max_value, start_value, position)
  values
    (p_campaign_id, 'character', 'Will of the Void',
     'The Void''s hold on you. Powers add to it; at 5 you lose control.',
     'eye', 'indigo', 0, 5, 0, 1)
  returning id into will;

  insert into public.meter_values (meter_id, character_id, value)
  select align, null, coalesce((select void_alignment from public.party_stats
                                where campaign_id = p_campaign_id), 0);

  insert into public.meter_values (meter_id, character_id, value, notes)
  select will, c.id, least(5, greatest(0, coalesce(c.will_of_void, 0))), nullif(c.will_of_void_notes, '')
  from public.characters c
  where c.campaign_id = p_campaign_id
    and (coalesce(c.will_of_void, 0) <> 0 or nullif(c.will_of_void_notes, '') is not null);

  for p in
    select * from (values
      (0, 'Director''s Cut', 3, 'Cut up to a 30-minute scene from the story.'),
      (1, 'Special Effects — Fireball', 1, 'Summon a pyrotechnic effect (max-level fireball).'),
      (2, 'Special Effects — Slow-Mo', 1, 'Slow time to avoid an incoming projectile.'),
      (3, 'Prop Placement', 1, 'Add a prop to the scene or replace an item.'),
      (4, 'Automated Dialogue Replacement', 1, 'Dub over another being''s speech.'),
      (5, 'Skill Montage', 1, 'Gain +5 to a single skill check.'),
      (6, 'Jump-Cut', 2, 'Teleport to another location via a jump-cut.'),
      (7, 'Guest Star', 2, 'Summon a character from a movie as a helpful companion.'),
      -- Its 3 points reach every character, the user's included, through the
      -- trigger below; a cost as well would count the user twice.
      (8, 'That''s a Wrap', 0, 'Call the end of a Void encounter (party must all be above level 2 will); all players add 3 points.'),
      (9, 'Script Writer', 1, 'Correct a previous bit of your dialogue with new dialogue.')
    ) as t(pos, name, cost, description)
  loop
    insert into public.campaign_abilities
      (campaign_id, name, description, cost_meter_id, cost_amount, who, slot, position)
    values (p_campaign_id, p.name, p.description, case when p.cost > 0 then will end, p.cost,
            'approval', null, p.pos)
    returning id into wrap;
    if p.name = 'That''s a Wrap' then
      insert into public.mechanic_triggers
        (campaign_id, event_kind, event_ability_id, effect, amount, target, target_meter_id, position)
      values (p_campaign_id, 'ability_used', wrap, 'add', '3', 'all', will, 0);
    end if;
  end loop;

  insert into public.mechanic_triggers
    (campaign_id, event_kind, event_meter_id, event_value, effect, amount, message, target, target_meter_id, position)
  values
    (p_campaign_id, 'meter_reaches', will, 5, 'add', '1', null, 'party', align, 1),
    (p_campaign_id, 'meter_reaches', will, 5, 'notify', null,
     'loses control for 1 turn, then WIS check or Unconscious', 'same', null, 2),
    (p_campaign_id, 'meter_reaches', align, 10, 'notify', null,
     'The Void encounter begins.', 'party', null, 3);

  insert into public.mechanic_triggers
    (campaign_id, event_kind, effect, amount, target, target_meter_id, position)
  values
    (p_campaign_id, 'long_rest', 'subtract', '1d6', 'same', will, 4),
    (p_campaign_id, 'short_rest', 'subtract', '1d4', 'same', will, 5);
end $$;

revoke all on function public.setup_void_mechanics(uuid) from public, anon, authenticated;
grant execute on function public.setup_void_mechanics(uuid) to service_role;

-- City of Stars, found by id (plan constraint), if this database has it.
do $$
begin
  if exists (select 1 from public.campaigns where id = 'e315232d-c261-47de-97d1-a00e48396eb2') then
    perform public.setup_void_mechanics('e315232d-c261-47de-97d1-a00e48396eb2');
  end if;
end $$;
