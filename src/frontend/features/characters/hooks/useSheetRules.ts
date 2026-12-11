import { useMemo } from "react";
import { characterBuild } from "../lib/holdings";
import { characterPreparedOutsideLimit } from "../lib/preparedLimit";
import type { CharacterWithScores } from "../types/character.types";
import { useRuleset } from "./useRuleset";

const NONE = new Set<string>();

/** What the rules engine says about a sheet, for the panels that read it. */
export function useSheetRules(character: CharacterWithScores) {
  const { ruleset } = useRuleset();
  return useMemo(() => {
    if (!ruleset) return { known: false, preparedOutsideLimit: NONE };
    return {
      /** The ruleset knows this species, background and class (decision 0006). */
      known: characterBuild(ruleset, character) !== null,
      /** Spells a rule keeps prepared, by lower-cased name. */
      preparedOutsideLimit: characterPreparedOutsideLimit(ruleset, character),
    };
  }, [ruleset, character]);
}
