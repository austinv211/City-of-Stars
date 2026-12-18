-- A player withdraws their own open ability request (#60, decision 0097).

alter table public.ability_requests drop constraint ability_requests_status_check;
alter table public.ability_requests
  add constraint ability_requests_status_check
  check (status in ('open', 'approved', 'declined', 'withdrawn'));

create or replace function public.withdraw_ability_request(p_request_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  r public.ability_requests;
begin
  select * into r from public.ability_requests where id = p_request_id for update;
  if r.id is null or not exists (
    select 1 from public.characters c
    where c.id = r.character_id and c.owner_id = auth.uid()
  ) then
    raise exception 'Only the character''s player can withdraw this' using errcode = '42501';
  end if;
  if r.status <> 'open' then
    raise exception 'This request was already answered' using errcode = '40001';
  end if;
  update public.ability_requests
  set status = 'withdrawn', answered_at = now(), answered_by = auth.uid()
  where id = r.id;
end $$;

revoke all on function public.withdraw_ability_request(uuid) from public, anon;
grant execute on function public.withdraw_ability_request(uuid) to authenticated;
