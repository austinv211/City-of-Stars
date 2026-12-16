import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";
import { DEFAULT_RULESET } from "@/lib/ruleset/build";
import { loadMonster } from "@/lib/ruleset/load";
import type { MonsterContent } from "@/lib/ruleset/schema";
import { creatureOf, formLabel } from "@/lib/ruleset/wildShape";
import { useRuleset } from "./useRuleset";

/**
 * Stat blocks and names for forms, by key (Wild Forms decision 0061). The
 * session's ruleset carries only Beasts; another form's block (an owlbear,
 * a dragon) is read once by key. A hybrid's key gives its creature's block.
 */
export function useFormBlocks(keys: readonly (string | null | undefined)[]) {
  const { ruleset } = useRuleset();
  const [fetched, setFetched] = useState<ReadonlyMap<string, MonsterContent>>(
    () => new Map(),
  );
  const wanted = [...new Set(keys.flatMap((k) => (k ? [creatureOf(k)] : [])))]
    .sort()
    .join(",");

  useEffect(() => {
    if (!ruleset || !wanted) return;
    let live = true;
    for (const key of wanted.split(",")) {
      if (ruleset.get("monster", key)) continue;
      loadMonster(supabase, DEFAULT_RULESET, key).then(
        (block) => {
          if (live && block) setFetched((had) => new Map(had).set(key, block));
        },
        (e: unknown) => {
          console.warn(e);
        },
      );
    }
    return () => {
      live = false;
    };
  }, [ruleset, wanted]);

  return useMemo(() => {
    const block = (key: string): MonsterContent | null => {
      const creature = creatureOf(key);
      return ruleset?.get("monster", creature) ?? fetched.get(creature) ?? null;
    };
    return {
      block,
      label: (key: string) => formLabel((c) => block(c)?.name, key),
    };
  }, [ruleset, fetched]);
}
