import type { SupabaseClient } from "@supabase/supabase-js";
import { Content, type MonsterContent } from "./schema";
import { Monster } from "./schema.monsters";
import { indexContent, type RulesetIndex } from "./types";

/**
 * Reads a ruleset from public.ruleset_content (decision 0002) and parses every
 * row with the same schema the content tests use. Content only changes with a
 * migration, so one load per session is enough.
 */

const cache = new Map<string, Promise<RulesetIndex>>();

/** PostgREST returns at most `max_rows` (1000) a request, so read in pages that size. */
const PAGE = 1000;

/** Every row of a ruleset, monsters only or everything but them. */
async function fetchRows(
  client: SupabaseClient,
  ruleset: string,
  monsters: boolean,
): Promise<unknown[]> {
  const rows: { data: unknown }[] = [];
  for (let from = 0; ; from += PAGE) {
    const base = client.from("ruleset_content").select("data").eq("ruleset", ruleset);
    const { data, error } = await (
      monsters ? base.eq("kind", "monster") : base.neq("kind", "monster")
    )
      .order("kind")
      .order("key")
      .range(from, from + PAGE - 1);
    if (error) throw new Error(`Couldn't load the ${ruleset} rules: ${error.message}`);
    const page = data as { data: unknown }[];
    rows.push(...page);
    if (page.length < PAGE) break;
  }
  if (rows.length === 0)
    throw new Error(`The ${ruleset} rules aren't loaded in this database`);
  return rows.map((r) => r.data);
}

async function fetchRuleset(client: SupabaseClient, ruleset: string) {
  const rows = await fetchRows(client, ruleset, false);
  return indexContent(rows.map((r) => Content.parse(r)));
}

/** One load per key per session; a failed load doesn't stick, so the next caller retries. */
function once<T>(cache: Map<string, Promise<T>>, key: string, load: () => Promise<T>) {
  let pending = cache.get(key);
  if (!pending) {
    pending = load();
    pending.catch(() => cache.delete(key));
    cache.set(key, pending);
  }
  return pending;
}

export function loadRuleset(
  client: SupabaseClient,
  ruleset: string,
): Promise<RulesetIndex> {
  return once(cache, ruleset, () => fetchRuleset(client, ruleset));
}

const monsterCache = new Map<string, Promise<MonsterContent[]>>();

/**
 * The ruleset's stat blocks. Kept out of loadRuleset: they're most of its
 * size and only the DM's monster screens read them.
 */
export function loadMonsters(
  client: SupabaseClient,
  ruleset: string,
): Promise<MonsterContent[]> {
  return once(monsterCache, ruleset, async () =>
    (await fetchRows(client, ruleset, true)).map((r) => Monster.parse(r)),
  );
}
