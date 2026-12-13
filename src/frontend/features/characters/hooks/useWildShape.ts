import { useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";
import { errorMessage } from "@/lib/errorMessage";
import { inForm, shapeShiftUpdate } from "../lib/shapeShift";
import type { CharacterWithScores } from "../types/character.types";
import { useRuleset } from "./useRuleset";

const USES = "Wild Shape";

/** Spends a Wild Shape use; false when the sheet tracks uses and none are left. */
async function spendUse(characterId: string): Promise<boolean> {
  const { data } = await supabase
    .from("character_resources")
    .select("id, current")
    .eq("character_id", characterId)
    .eq("name", USES)
    .maybeSingle();
  if (!data) return true;
  if (data.current <= 0) return false;
  await supabase
    .from("character_resources")
    .update({ current: data.current - 1 })
    .eq("id", data.id);
  return true;
}

/**
 * Shape-shifting into a known form and back (decision 0020). `shown` is the
 * character as the sheet should display it: in its form while shape-shifted.
 */
export function useWildShape(
  character: CharacterWithScores | null,
  onChanged: () => void,
) {
  const { ruleset } = useRuleset();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const key = character?.wild_shape ?? null;
  const form = key ? (ruleset?.get("monster", key) ?? null) : null;
  const shown = useMemo(
    () => (character && form ? inForm(character, form) : character),
    [character, form],
  );

  async function write(work: () => Promise<string | null>) {
    setBusy(true);
    setError(null);
    try {
      const problem = await work();
      if (problem) setError(problem);
      else onChanged();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return {
    form,
    shown,
    busy,
    error,
    shift: (formKey: string) =>
      write(async () => {
        if (!character) return null;
        if (!(await spendUse(character.id))) return "No Wild Shape uses left.";
        const { error: e } = await supabase
          .from("characters")
          .update(shapeShiftUpdate(character, formKey, character.level))
          .eq("id", character.id);
        if (e) throw e;
        return null;
      }),
    revert: () =>
      write(async () => {
        if (!character) return null;
        const { error: e } = await supabase
          .from("characters")
          .update({ wild_shape: null })
          .eq("id", character.id);
        if (e) throw e;
        return null;
      }),
  };
}

export type WildShape = ReturnType<typeof useWildShape>;
