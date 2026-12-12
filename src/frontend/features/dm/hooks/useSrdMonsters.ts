import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { DEFAULT_RULESET } from "@/lib/ruleset/build";
import { loadMonsters } from "@/lib/ruleset/load";
import type { MonsterContent } from "@/lib/ruleset/schema";

/** The 2024 SRD stat blocks, loaded once per session; null until they arrive. */
export function useSrdMonsters() {
  const [monsters, setMonsters] = useState<MonsterContent[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    loadMonsters(supabase, DEFAULT_RULESET).then(
      (m) => live && setMonsters(m),
      (e: unknown) => live && setError(e instanceof Error ? e.message : String(e)),
    );
    return () => {
      live = false;
    };
  }, []);

  return { monsters, error };
}
