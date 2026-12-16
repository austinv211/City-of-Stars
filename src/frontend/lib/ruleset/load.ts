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

/**
 * Which rows to read: everything but monsters, every monster, or only the
 * Beasts, which Wild Shape's forms choice offers (decision 0020).
 */
type Rows = "rules" | "monsters" | "beasts";

/** Every row of a ruleset of one of those sorts. */
async function fetchRows(
  client: SupabaseClient,
  ruleset: string,
  which: Rows,
): Promise<unknown[]> {
  const rows: { data: unknown }[] = [];
  for (let from = 0; ; from += PAGE) {
    const base = client.from("ruleset_content").select("data").eq("ruleset", ruleset);
    const query =
      which === "rules"
        ? base.neq("kind", "monster")
        : which === "monsters"
          ? base.eq("kind", "monster")
          : base.eq("kind", "monster").like("data->>type", "Beast%");
    const { data, error } = await query
      .order("kind")
      .order("key")
      .range(from, from + PAGE - 1);
    if (error) throw new Error(`Couldn't load the ${ruleset} rules: ${error.message}`);
    const page = data as { data: unknown }[];
    rows.push(...page);
    if (page.length < PAGE) break;
  }
  if (rows.length === 0 && which !== "beasts")
    throw new Error(`The ${ruleset} rules aren't loaded in this database`);
  return rows.map((r) => r.data);
}

async function fetchRuleset(client: SupabaseClient, ruleset: string) {
  const [rules, beasts] = await Promise.all([
    fetchRows(client, ruleset, "rules"),
    fetchRows(client, ruleset, "beasts"),
  ]);
  return indexContent([
    ...rules.map((r) => Content.parse(r)),
    ...beasts.map((r) => Monster.parse(r)),
  ]);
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

const oneMonster = new Map<string, Promise<MonsterContent | null>>();

/**
 * One stat block by key, for a form that isn't a Beast (an ultimate form,
 * Wild Forms decision 0061), without loading every monster.
 */
export function loadMonster(
  client: SupabaseClient,
  ruleset: string,
  key: string,
): Promise<MonsterContent | null> {
  return once(oneMonster, `${ruleset}:${key}`, async () => {
    const { data, error } = await client
      .from("ruleset_content")
      .select("data")
      .eq("ruleset", ruleset)
      .eq("kind", "monster")
      .eq("key", key)
      .maybeSingle<{ data: unknown }>();
    if (error) throw new Error(`Couldn't load ${key}: ${error.message}`);
    return data ? Monster.parse(data.data) : null;
  });
}

const monsterCache = new Map<string, Promise<MonsterContent[]>>();

/**
 * The ruleset's stat blocks. Kept out of loadRuleset, which carries only the
 * Beasts: the rest are most of its size and only the DM's screens read them.
 */
export function loadMonsters(
  client: SupabaseClient,
  ruleset: string,
): Promise<MonsterContent[]> {
  return once(monsterCache, ruleset, async () =>
    (await fetchRows(client, ruleset, "monsters")).map((r) => Monster.parse(r)),
  );
}
