-- Ruleset content as data (decision 0002) and each character's build
-- (decision 0009). Rows are written only by generated migrations
-- (npm run ruleset:sync), so there is no write policy.

CREATE TABLE IF NOT EXISTS public.ruleset_content (
  ruleset text  not null,
  kind    text  not null,
  key     text  not null,
  data    jsonb not null,
  source  jsonb not null,
  primary key (ruleset, kind, key)
);

ALTER TABLE public.ruleset_content ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "ruleset_content: signed-in read" ON public.ruleset_content;
CREATE POLICY "ruleset_content: signed-in read" ON public.ruleset_content
  FOR SELECT TO authenticated USING (true);

-- { ruleset, selection, decisions }; null for characters built before the engine.
ALTER TABLE public.characters ADD COLUMN IF NOT EXISTS build jsonb;
