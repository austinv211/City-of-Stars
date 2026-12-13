import { useState } from "react";
import { supabase } from "@/lib/supabase";
import type { CharacterProficiency } from "../types/character.types";

/** A skill's dot cycles none → proficient → expertise → none. */
export function useSkillCycle(
  proficiencies: CharacterProficiency[],
  characterId: string | undefined,
  onRefresh?: () => void,
) {
  const [busy, setBusy] = useState<string | null>(null);

  async function cycle(skill: string) {
    if (!characterId || busy) return;
    setBusy(skill);
    const prof = proficiencies.find((p) => p.skill === skill);
    const table = supabase.from("character_proficiencies");
    if (!prof)
      await table.insert({
        character_id: characterId,
        skill,
        is_expertise: false,
        source: "class",
      });
    else if (!prof.is_expertise)
      await table.update({ is_expertise: true }).eq("id", prof.id);
    else await table.delete().eq("id", prof.id);
    setBusy(null);
    onRefresh?.();
  }

  return { busy, cycle };
}
