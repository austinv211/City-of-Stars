import type { SupabaseClient } from "@supabase/supabase-js";
import { Content } from "./schema";
import { indexContent, type RulesetIndex } from "./types";

/**
 * Reads a ruleset from public.ruleset_content (decision 0002) and parses every
 * row with the same schema the content tests use. Content only changes with a
 * migration, so one load per session is enough.
 */

const cache = new Map<string, Promise<RulesetIndex>>();

/** Comfortably above the 666 rows dnd-2024 has; PostgREST caps unranged reads. */
const MAX_ROWS = 5000;

async function fetchRuleset(
  client: SupabaseClient,
  ruleset: string,
): Promise<RulesetIndex> {
  const { data, error } = await client
    .from("ruleset_content")
    .select("data")
    .eq("ruleset", ruleset)
    .range(0, MAX_ROWS - 1);
  if (error) throw new Error(`Couldn't load the ${ruleset} rules: ${error.message}`);
  const rows = data as { data: unknown }[];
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
