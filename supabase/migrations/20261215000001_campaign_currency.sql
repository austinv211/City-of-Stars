-- ─────────────────────────────────────────────────────────────────────────────
-- Campaign currency and character money (decisions 0028, 0029, 0040, 0041).
--
-- campaigns.currency is the campaign's money: D&D coins unless the DM chose
-- otherwise. Every insert path gets it from the column default, so no
-- campaign is ever without one. characters.money is a count per
-- denomination id, in whole numbers.
--
-- Money changes only through set_money (the owner or the campaign's DM, and
-- only if the wallet is still what the caller saw) and
-- change_campaign_currency (the campaign's creator converts every wallet in
-- one transaction). A trigger refuses any other write by a signed-in user.
-- The maths matches src/frontend/core/lib/currency.ts.
-- ─────────────────────────────────────────────────────────────────────────────

-- A currency the app can use: a kind, a name, what 1 GP is worth, and
-- denominations with unique ids and symbols, one of them worth 1.
create or replace function public.currency_is_valid(c jsonb)
returns boolean
language sql
immutable
set search_path = public
as $$
  select
    jsonb_typeof(c) = 'object'
    and c ->> 'kind' in ('coins', 'decimal')
    and length(trim(coalesce(c ->> 'name', ''))) > 0
    and jsonb_typeof(c -> 'gpValue') = 'number'
    and (c ->> 'gpValue')::numeric >= 1
    and (c ->> 'gpValue')::numeric = trunc((c ->> 'gpValue')::numeric)
    and jsonb_typeof(c -> 'denominations') = 'array'
    and jsonb_array_length(c -> 'denominations') > 0
    and not exists (
      select 1 from jsonb_array_elements(c -> 'denominations') d
      where length(coalesce(d ->> 'id', '')) = 0
         or length(trim(coalesce(d ->> 'symbol', ''))) = 0
         or jsonb_typeof(d -> 'value') <> 'number'
         or (d ->> 'value')::numeric < 1
         or (d ->> 'value')::numeric <> trunc((d ->> 'value')::numeric)
    )
    and exists (
      select 1 from jsonb_array_elements(c -> 'denominations') d
      where (d ->> 'value')::numeric = 1
    )
    and (select count(distinct d ->> 'id') = count(*)
           and count(distinct trim(d ->> 'symbol')) = count(*)
         from jsonb_array_elements(c -> 'denominations') d);
$$;

alter table public.campaigns
  add column currency jsonb not null default '{
    "kind": "coins",
    "name": "D&D coins",
    "gpValue": 100,
    "symbolAfter": true,
    "denominations": [
      {"id": "pp", "name": "Platinum", "symbol": "PP", "value": 1000},
      {"id": "gp", "name": "Gold", "symbol": "GP", "value": 100},
      {"id": "ep", "name": "Electrum", "symbol": "EP", "value": 50, "noChange": true},
      {"id": "sp", "name": "Silver", "symbol": "SP", "value": 10},
      {"id": "cp", "name": "Copper", "symbol": "CP", "value": 1}
    ]
  }'::jsonb
  constraint campaigns_currency_valid check (public.currency_is_valid(currency));

alter table public.characters
  add column money jsonb not null default '{}'::jsonb
  constraint characters_money_object check (jsonb_typeof(money) = 'object');

-- The wallet's worth in the currency's smallest denomination.
create or replace function public.money_value(w jsonb, c jsonb)
returns bigint
language sql
immutable
set search_path = public
as $$
  select coalesce(sum((w ->> (d ->> 'id'))::bigint * (d ->> 'value')::bigint), 0)::bigint
  from jsonb_array_elements(c -> 'denominations') d
  where w ? (d ->> 'id');
$$;

-- A value as a wallet: one balance for a decimal currency, otherwise the
-- largest coins first, never giving change in a noChange coin.
create or replace function public.money_of(v bigint, c jsonb)
returns jsonb
language plpgsql
immutable
set search_path = public
as $$
declare
  d jsonb;
  out jsonb := '{}'::jsonb;
  left_over bigint := greatest(v, 0);
  n bigint;
begin
  if c ->> 'kind' = 'decimal' then
    select d2 into d from jsonb_array_elements(c -> 'denominations') d2
    where (d2 ->> 'value')::bigint = 1 limit 1;
    return case when left_over > 0
      then jsonb_build_object(d ->> 'id', left_over) else '{}'::jsonb end;
  end if;
  for d in
    select x from jsonb_array_elements(c -> 'denominations') x
    order by (x ->> 'value')::bigint desc
  loop
    continue when coalesce((d ->> 'noChange')::boolean, false);
    n := left_over / (d ->> 'value')::bigint;
    if n > 0 then
      out := out || jsonb_build_object(d ->> 'id', n);
      left_over := left_over - n * (d ->> 'value')::bigint;
    end if;
  end loop;
  return out;
end;
$$;

-- The wallet without denominations it no longer holds.
create or replace function public.money_tidy(w jsonb)
returns jsonb
language sql
immutable
set search_path = public
as $$
  select coalesce(jsonb_object_agg(key, value), '{}'::jsonb)
  from jsonb_each(w)
  where value <> '0'::jsonb;
$$;

-- Signed-in users write money only through the functions below, which set
-- cos.money_write for their own transaction.
create or replace function public.guard_character_money()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if coalesce(auth.role(), '') in ('authenticated', 'anon')
     and coalesce(current_setting('cos.money_write', true), '') <> 'on'
     and (tg_op = 'INSERT' and new.money <> '{}'::jsonb
          or tg_op = 'UPDATE' and new.money is distinct from old.money) then
    raise exception 'money changes through set_money' using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger characters_guard_money
  before insert or update on public.characters
  for each row execute function public.guard_character_money();

-- R14: the owner or the campaign's DM sets a character's money, if it is
-- still `p_expected`; otherwise 40001 and the caller reloads.
create or replace function public.set_money(
  p_character_id uuid,
  p_expected jsonb,
  p_next jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  ch record;
  cur jsonb;
  k text;
  v jsonb;
begin
  select c.id, c.owner_id, c.campaign_id, c.money into ch
  from public.characters c where c.id = p_character_id
  for update;

  if ch.id is null
     or (ch.owner_id is distinct from auth.uid()
         and not public.is_campaign_dm(ch.campaign_id)) then
    raise exception 'set_money: not your character' using errcode = '42501';
  end if;

  select currency into cur from public.campaigns where id = ch.campaign_id;

  if jsonb_typeof(p_next) <> 'object' then
    raise exception 'set_money: money must be an object' using errcode = '22023';
  end if;
  for k, v in select key, value from jsonb_each(p_next) loop
    if not exists (select 1 from jsonb_array_elements(cur -> 'denominations') d
                   where d ->> 'id' = k)
       or jsonb_typeof(v) <> 'number'
       or v::text::numeric < 0
       or v::text::numeric <> trunc(v::text::numeric) then
      raise exception 'set_money: % is not a count of this campaign''s money', k
        using errcode = '22023';
    end if;
  end loop;

  if public.money_tidy(ch.money) <> public.money_tidy(coalesce(p_expected, '{}'::jsonb)) then
    raise exception 'set_money: money changed meanwhile' using errcode = '40001';
  end if;

  perform set_config('cos.money_write', 'on', true);
  update public.characters set money = public.money_tidy(p_next) where id = ch.id;
  return public.money_tidy(p_next);
end;
$$;

-- R19: the campaign's creator changes its currency; every wallet converts
-- by value through GP, rounded down, in the same transaction.
create or replace function public.change_campaign_currency(
  p_campaign_id uuid,
  p_currency jsonb
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  old_cur jsonb;
  creator uuid;
begin
  select currency, created_by into old_cur, creator
  from public.campaigns where id = p_campaign_id
  for update;

  if creator is null or creator is distinct from auth.uid() then
    raise exception 'change_campaign_currency: only the campaign''s creator'
      using errcode = '42501';
  end if;
  if not public.currency_is_valid(p_currency) then
    raise exception 'change_campaign_currency: not a usable currency'
      using errcode = '22023';
  end if;

  perform set_config('cos.money_write', 'on', true);
  update public.characters
  set money = public.money_of(
    (public.money_value(money, old_cur) * (p_currency ->> 'gpValue')::bigint)
      / (old_cur ->> 'gpValue')::bigint,
    p_currency)
  where campaign_id = p_campaign_id;

  update public.campaigns set currency = p_currency where id = p_campaign_id;
end;
$$;

-- R16: moves a campaign's existing money into wallets: currency_dollars
-- (whole units of a decimal currency's main denomination) and "Gold
-- Pieces" items (at the currency's GP value; with a GP-sized coin they stay
-- as that coin). The items are removed. Run by this migration and the db
-- suite; not callable by users.
create or replace function public.backfill_campaign_money(
  p_campaign_id uuid,
  p_currency jsonb
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  ch record;
  gold bigint;
  main_value bigint;
  gp_coin text;
begin
  update public.campaigns set currency = p_currency where id = p_campaign_id;

  select (d ->> 'value')::bigint into main_value
  from jsonb_array_elements(p_currency -> 'denominations') d
  order by (d ->> 'value')::bigint desc limit 1;

  select d ->> 'id' into gp_coin
  from jsonb_array_elements(p_currency -> 'denominations') d
  where p_currency ->> 'kind' = 'coins'
    and (d ->> 'value')::bigint = (p_currency ->> 'gpValue')::bigint
  limit 1;

  for ch in
    select id, money, currency_dollars from public.characters
    where campaign_id = p_campaign_id
  loop
    select coalesce(sum(quantity), 0) into gold
    from public.character_inventory
    where character_id = ch.id and item_name ilike 'gold piece%';

    if gp_coin is not null then
      update public.characters
      set money = public.money_tidy(ch.money || jsonb_build_object(
        gp_coin, coalesce((ch.money ->> gp_coin)::bigint, 0) + gold))
      where id = ch.id;
    else
      update public.characters
      set money = public.money_of(
        public.money_value(ch.money, p_currency)
          + case when p_currency ->> 'kind' = 'decimal'
              then coalesce(ch.currency_dollars, 0)::bigint * main_value else 0 end
          + gold * (p_currency ->> 'gpValue')::bigint,
        p_currency)
      where id = ch.id;
    end if;

    delete from public.character_inventory
    where character_id = ch.id and item_name ilike 'gold piece%';
  end loop;
end;
$$;

revoke all on function public.set_money(uuid, jsonb, jsonb) from public, anon;
grant execute on function public.set_money(uuid, jsonb, jsonb) to authenticated;
revoke all on function public.change_campaign_currency(uuid, jsonb) from public, anon;
grant execute on function public.change_campaign_currency(uuid, jsonb) to authenticated;
revoke all on function public.backfill_campaign_money(uuid, jsonb) from public, anon, authenticated;
grant execute on function public.backfill_campaign_money(uuid, jsonb) to service_role;

-- Existing data. City of Stars (decision 0029: Dollars at 1 GP = $100);
-- every other campaign keeps D&D coins and only its Gold Pieces items move.
do $$
declare
  cos constant uuid := 'e315232d-c261-47de-97d1-a00e48396eb2';
  camp record;
begin
  for camp in select id from public.campaigns loop
    if camp.id = cos then
      perform public.backfill_campaign_money(camp.id, '{
        "kind": "decimal",
        "name": "Dollars",
        "gpValue": 10000,
        "denominations": [
          {"id": "usd", "name": "Dollar", "symbol": "$", "value": 100},
          {"id": "cent", "name": "Cent", "symbol": "¢", "value": 1}
        ]
      }'::jsonb);
    else
      perform public.backfill_campaign_money(
        camp.id,
        (select currency from public.campaigns where id = camp.id));
    end if;
  end loop;
end;
$$;
