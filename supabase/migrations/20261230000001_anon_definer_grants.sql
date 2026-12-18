-- Signed-out callers can't run SECURITY DEFINER functions that write data
-- (#62, decision 0099). Both already refuse anyone but the DM.

revoke all on function public.level_up_campaign(uuid), public.set_campaign_session(uuid, integer)
  from public, anon;
grant execute on function public.level_up_campaign(uuid), public.set_campaign_session(uuid, integer)
  to authenticated;
