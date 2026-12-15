-- Add-on base (stage 2; decisions 0030, 0036, 0050, 0052).
--
-- An add-on is switched on per campaign. The first switch installs its
-- bundle of meters, abilities and triggers, each marked with the add-on's
-- id; switching off sets those rows' `enabled` to false, so stage 1's read
-- policies and engine skip them, and nothing is deleted. Each switch leaves
-- a line in addon_notices for players.

-- ── Ownership of stage 1 mechanics ──────────────────────────────────────────

alter table public.campaign_meters    add column addon_id text;
alter table public.campaign_abilities add column addon_id text;
alter table public.mechanic_triggers  add column addon_id text;

-- ── Tables ──────────────────────────────────────────────────────────────────

create table public.campaign_addons (
  campaign_id   uuid not null references public.campaigns(id) on delete cascade,
  addon_id      text not null check (addon_id ~ '^[a-z][a-z0-9-]{1,39}$'),
  enabled       boolean not null default false,
  settings      jsonb not null default '{}'::jsonb,
  data          jsonb not null default '{}'::jsonb,
  data_version  integer not null default 1,
  updated_at    timestamptz not null default now(),
  primary key (campaign_id, addon_id)
);

create table public.character_addon_data (
  character_id  uuid not null references public.characters(id) on delete cascade,
  addon_id      text not null check (addon_id ~ '^[a-z][a-z0-9-]{1,39}$'),
  data          jsonb not null default '{}'::jsonb,
  data_version  integer not null default 1,
  updated_at    timestamptz not null default now(),
  primary key (character_id, addon_id)
);

create table public.addon_notices (
  id           uuid primary key default gen_random_uuid(),
  campaign_id  uuid not null references public.campaigns(id) on delete cascade,
  addon_id     text not null,
  enabled      boolean not null,
  created_by   uuid references auth.users(id) on delete set null,
  created_at   timestamptz not null default now()
);
create index addon_notices_campaign on public.addon_notices (campaign_id, created_at desc);

-- Each user's last-seen time per campaign (decision 0052).
create table public.addon_notice_reads (
  user_id      uuid not null references auth.users(id) on delete cascade,
  campaign_id  uuid not null references public.campaigns(id) on delete cascade,
  seen_at      timestamptz not null default now(),
  primary key (user_id, campaign_id)
);

-- ── RLS ─────────────────────────────────────────────────────────────────────

alter table public.campaign_addons      enable row level security;
alter table public.character_addon_data enable row level security;
alter table public.addon_notices        enable row level security;
alter table public.addon_notice_reads   enable row level security;

create policy campaign_addons_read on public.campaign_addons for select to authenticated
  using (public.is_campaign_dm(campaign_id) or public.is_campaign_member(campaign_id));
-- Settings and campaign data are the DM's; switching goes through the functions below.
create policy campaign_addons_dm_update on public.campaign_addons for update to authenticated
  using (public.is_campaign_dm(campaign_id)) with check (public.is_campaign_dm(campaign_id));

-- Who may touch a character's add-on data: its owner, or its campaign's DM (R7).
create or replace function public.can_write_character_addon(p_character_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.characters c
    where c.id = p_character_id
      and (c.owner_id = auth.uid() or (c.campaign_id is not null and public.is_campaign_dm(c.campaign_id)))
  )
$$;

create or replace function public.can_read_character_addon(p_character_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.characters c
    where c.id = p_character_id
      and (c.owner_id = auth.uid() or (c.campaign_id is not null and public.is_campaign_member(c.campaign_id))
           or (c.campaign_id is not null and public.is_campaign_dm(c.campaign_id)))
  )
$$;

create policy character_addon_data_read on public.character_addon_data for select to authenticated
  using (public.can_read_character_addon(character_id));
create policy character_addon_data_write on public.character_addon_data for insert to authenticated
  with check (public.can_write_character_addon(character_id));
create policy character_addon_data_update on public.character_addon_data for update to authenticated
  using (public.can_write_character_addon(character_id))
  with check (public.can_write_character_addon(character_id));

create policy addon_notices_read on public.addon_notices for select to authenticated
  using (public.is_campaign_dm(campaign_id) or public.is_campaign_member(campaign_id));

create policy addon_notice_reads_own on public.addon_notice_reads for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

grant select, update on public.campaign_addons to authenticated;
grant select, insert, update on public.character_addon_data to authenticated;
grant select on public.addon_notices to authenticated;
grant select, insert, update on public.addon_notice_reads to authenticated;
revoke all on public.campaign_addons, public.character_addon_data, public.addon_notices,
  public.addon_notice_reads from anon;

-- ── Guard: an add-on's mechanics stay while it is on (R5) ───────────────────

create or replace function public.guard_addon_mechanic()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if old.addon_id is not null
     and (tg_op = 'DELETE' or (old.enabled and not new.enabled))
     -- A campaign being deleted takes everything with it.
     and exists (select 1 from public.campaigns c where c.id = old.campaign_id)
     and exists (select 1 from public.campaign_addons a
                 where a.campaign_id = old.campaign_id and a.addon_id = old.addon_id and a.enabled) then
    raise exception 'Switch the add-on off before removing its mechanics' using errcode = '42501';
  end if;
  return coalesce(new, old);
end $$;

create trigger campaign_meters_addon_guard before update or delete on public.campaign_meters
  for each row execute function public.guard_addon_mechanic();
create trigger campaign_abilities_addon_guard before update or delete on public.campaign_abilities
  for each row execute function public.guard_addon_mechanic();
create trigger mechanic_triggers_addon_guard before update or delete on public.mechanic_triggers
  for each row execute function public.guard_addon_mechanic();

-- ── Switching ───────────────────────────────────────────────────────────────

-- Installs a bundle: {meters: [{key, scope, name, ...}], abilities: [{key,
-- name, cost_meter, ...}], triggers: [{event_kind, event_ability,
-- event_meter, target_meter, ...}]}. Keys stand in for ids.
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
    insert into public.campaign_meters (campaign_id, addon_id, scope, name, description, icon, color,
                                        min_value, max_value, start_value, position)
    values (p_campaign_id, p_addon_id, item->>'scope', item->>'name', item->>'description',
            item->>'icon', coalesce(item->>'color', 'indigo'), coalesce((item->>'min_value')::int, 0),
            (item->>'max_value')::int, coalesce((item->>'start_value')::int, 0), 1000 + pos)
    returning id into new_id;
    ids := ids || jsonb_build_object('meter:' || (item->>'key'), new_id);
    pos := pos + 1;
  end loop;

  for item in select * from jsonb_array_elements(coalesce(p_bundle->'abilities', '[]'::jsonb)) loop
    insert into public.campaign_abilities (campaign_id, addon_id, name, description, cost_meter_id,
                                           cost_amount, who, slot, position)
    values (p_campaign_id, p_addon_id, item->>'name', item->>'description',
            (ids->>('meter:' || (item->>'cost_meter')))::uuid, coalesce((item->>'cost_amount')::int, 0),
            coalesce(item->>'who', 'approval'), item->>'slot', 1000 + pos)
    returning id into new_id;
    ids := ids || jsonb_build_object('ability:' || (item->>'key'), new_id);
    pos := pos + 1;
  end loop;

  for item in select * from jsonb_array_elements(coalesce(p_bundle->'triggers', '[]'::jsonb)) loop
    insert into public.mechanic_triggers (campaign_id, addon_id, event_kind, event_ability_id,
                                          event_meter_id, event_value, effect, amount, message,
                                          target, target_meter_id, position)
    values (p_campaign_id, p_addon_id, item->>'event_kind',
            (ids->>('ability:' || (item->>'event_ability')))::uuid,
            (ids->>('meter:' || (item->>'event_meter')))::uuid, (item->>'event_value')::int,
            item->>'effect', item->>'amount', item->>'message', coalesce(item->>'target', 'same'),
            (ids->>('meter:' || (item->>'target_meter')))::uuid, 1000 + pos);
    pos := pos + 1;
  end loop;
end $$;

create or replace function public.set_addon_rows_enabled(
  p_campaign_id uuid, p_addon_id text, p_enabled boolean
)
returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.campaign_meters set enabled = p_enabled
    where campaign_id = p_campaign_id and addon_id = p_addon_id;
  update public.campaign_abilities set enabled = p_enabled
    where campaign_id = p_campaign_id and addon_id = p_addon_id;
  update public.mechanic_triggers set enabled = p_enabled
    where campaign_id = p_campaign_id and addon_id = p_addon_id;
end $$;

create or replace function public.enable_addon(
  p_campaign_id uuid, p_addon_id text, p_bundle jsonb default '{}'::jsonb
)
returns void language plpgsql security definer set search_path = '' as $$
declare
  was_on boolean;
  installed boolean;
begin
  if not public.is_campaign_dm(p_campaign_id) then
    raise exception 'Only the DM switches add-ons' using errcode = '42501';
  end if;
  select enabled into was_on from public.campaign_addons
    where campaign_id = p_campaign_id and addon_id = p_addon_id for update;
  if coalesce(was_on, false) then return; end if;

  installed := exists (select 1 from public.campaign_meters where campaign_id = p_campaign_id and addon_id = p_addon_id)
            or exists (select 1 from public.campaign_abilities where campaign_id = p_campaign_id and addon_id = p_addon_id)
            or exists (select 1 from public.mechanic_triggers where campaign_id = p_campaign_id and addon_id = p_addon_id);
  if installed then
    perform public.set_addon_rows_enabled(p_campaign_id, p_addon_id, true);
  else
    perform public.install_addon_bundle(p_campaign_id, p_addon_id, p_bundle);
  end if;

  insert into public.campaign_addons (campaign_id, addon_id, enabled, updated_at)
  values (p_campaign_id, p_addon_id, true, now())
  on conflict (campaign_id, addon_id) do update set enabled = true, updated_at = now();
  insert into public.addon_notices (campaign_id, addon_id, enabled, created_by)
  values (p_campaign_id, p_addon_id, true, auth.uid());
end $$;

create or replace function public.disable_addon(p_campaign_id uuid, p_addon_id text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_campaign_dm(p_campaign_id) then
    raise exception 'Only the DM switches add-ons' using errcode = '42501';
  end if;
  update public.campaign_addons set enabled = false, updated_at = now()
    where campaign_id = p_campaign_id and addon_id = p_addon_id and enabled;
  if not found then return; end if;
  perform public.set_addon_rows_enabled(p_campaign_id, p_addon_id, false);
  insert into public.addon_notices (campaign_id, addon_id, enabled, created_by)
  values (p_campaign_id, p_addon_id, false, auth.uid());
end $$;

revoke all on function public.install_addon_bundle(uuid, text, jsonb),
  public.set_addon_rows_enabled(uuid, text, boolean),
  public.guard_addon_mechanic()
  from public, anon, authenticated;
revoke all on function public.enable_addon(uuid, text, jsonb), public.disable_addon(uuid, text),
  public.can_write_character_addon(uuid), public.can_read_character_addon(uuid)
  from public, anon;
grant execute on function public.enable_addon(uuid, text, jsonb), public.disable_addon(uuid, text),
  public.can_write_character_addon(uuid), public.can_read_character_addon(uuid)
  to authenticated;

-- ── Realtime ────────────────────────────────────────────────────────────────

do $$
declare t text;
begin
  foreach t in array array['campaign_addons', 'addon_notices'] loop
    if not exists (select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;
