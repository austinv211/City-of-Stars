-- touch_campaign_mechanics is a trigger function: only its triggers should run
-- it. Postgres grants EXECUTE to PUBLIC by default, so the security advisor
-- listed it as callable by anon and authenticated (#37). PostgREST hides
-- trigger functions, so nothing could call it through the API; this closes the
-- grant itself.
revoke execute on function public.touch_campaign_mechanics() from public, anon, authenticated;
