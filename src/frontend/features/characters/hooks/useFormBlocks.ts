import { useEffect, useMemo, useState } from "react";
import { useAddOnForms } from "@/core/addons/addOnForms";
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
 * An add-on's own forms (decision 0064) come from its campaign data.
 */
export function useFormBlocks(keys: readonly (string | null | undefined)[]) {
  const { ruleset } = useRuleset();
  const addOnForms = useAddOnForms();
  const custom = useMemo(
    () => new Map(addOnForms.map((f) => [f.key, f.block])),
    [addOnForms],
  );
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
      if (custom.has(key) || ruleset.get("monster", key)) continue;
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
  }, [ruleset, custom, wanted]);

  return useMemo(() => {
    const block = (key: string): MonsterContent | null => {
      const creature = creatureOf(key);
      return (
        custom.get(creature) ??
        ruleset?.get("monster", creature) ??
        fetched.get(creature) ??
        null
      );
    };
    return {
      block,
      label: (key: string) => formLabel((c) => block(c)?.name, key),
    };
  }, [ruleset, custom, fetched]);
}

/**
 * Forms by key, once each and in order, as stat blocks: a Druid's picks and
 * the forms an add-on granted them (decision 0064). Unread keys are left out.
 */
export function useFormList(keys: readonly string[]): MonsterContent[] {
  const unique = [...new Set(keys)];
  const { block } = useFormBlocks(unique);
  return unique.flatMap((k) => {
    const m = block(k);
    return m ? [m] : [];
  });
}
