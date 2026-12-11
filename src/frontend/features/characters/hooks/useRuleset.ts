import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { DEFAULT_RULESET } from "@/lib/ruleset/build";
import { loadRuleset } from "@/lib/ruleset/load";
import type { RulesetIndex } from "@/lib/ruleset/engine";

/** The ruleset's content, loaded once per session (decision 0002). */
export function useRuleset(name: string = DEFAULT_RULESET) {
  const [ruleset, setRuleset] = useState<RulesetIndex | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    loadRuleset(supabase, name).then(
      (r) => live && setRuleset(r),
      (e: unknown) => live && setError(e instanceof Error ? e.message : String(e)),
    );
    return () => {
      live = false;
    };
  }, [name]);

  return { ruleset, error };
}
