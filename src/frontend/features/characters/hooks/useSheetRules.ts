import { useMemo } from "react";
import { characterPreparedOutsideLimit } from "../lib/preparedLimit";
import type { CharacterWithScores } from "../types/character.types";
import { useRuleset } from "./useRuleset";

const NONE = new Set<string>();

/** What the rules engine says about a sheet, for the panels that read it. */
export function useSheetRules(character: CharacterWithScores) {
  const { ruleset } = useRuleset();
  return useMemo(
    () => ({
      /** Spells a rule keeps prepared, by lower-cased name. */
      preparedOutsideLimit: ruleset
        ? characterPreparedOutsideLimit(ruleset, character)
        : NONE,
    }),
    [ruleset, character],
  );
}
