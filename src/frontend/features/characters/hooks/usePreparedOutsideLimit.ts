import { useMemo } from "react";
import { characterPreparedOutsideLimit } from "../lib/preparedLimit";
import type { CharacterWithScores } from "../types/character.types";
import { useRuleset } from "./useRuleset";

const NONE = new Set<string>();

/** Spells a rule keeps prepared for this character, by lower-cased name. */
export function usePreparedOutsideLimit(character: CharacterWithScores): Set<string> {
  const { ruleset } = useRuleset();
  return useMemo(
    () => (ruleset ? characterPreparedOutsideLimit(ruleset, character) : NONE),
    [ruleset, character],
  );
}
