import type { SupabaseClient } from "@supabase/supabase-js";
import { Content } from "./schema";
import { indexContent, type RulesetIndex } from "./types";

/**
 * Reads a ruleset from public.ruleset_content (decision 0002) and parses every
 * row with the same schema the content tests use. Content only changes with a
 * migration, so one load per session is enough.
 */

const cache = new Map<string, Promise<RulesetIndex>>();

/** PostgREST returns at most `max_rows` (1000) a request, so read in pages that size. */
const PAGE = 1000;

async function fetchRuleset(
  client: SupabaseClient,
  ruleset: string,
): Promise<RulesetIndex> {
  const rows: { data: unknown }[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await client
      .from("ruleset_content")
      .select("data")
      .eq("ruleset", ruleset)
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
  return indexContent(rows.map((r) => Content.parse(r.data)));
}

export function loadRuleset(
  client: SupabaseClient,
  ruleset: string,
): Promise<RulesetIndex> {
  let pending = cache.get(ruleset);
  if (!pending) {
    pending = fetchRuleset(client, ruleset);
    // A failed load shouldn't stick: let the next caller retry.
    pending.catch(() => cache.delete(ruleset));
    cache.set(ruleset, pending);
  }
  return pending;
}
