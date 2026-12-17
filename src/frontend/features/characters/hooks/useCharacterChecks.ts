import { useMemo } from "react";
import { characterChecks } from "../lib/sheetNumbers";
import { useCharacter } from "./useCharacter";
import { useSheetRules } from "./useSheetRules";

/**
 * A character's modifiers for the DM's roll requests, off the sheet
 * (decision 0091); null until the character and the rules load, so what's
 * rolled is what the sheet would roll.
 */
export function useCharacterChecks(characterId: string) {
  const { character } = useCharacter(characterId);
  const rules = useSheetRules(character);
  return useMemo(
    () => (character && rules.ready ? characterChecks(character, rules) : null),
    [character, rules],
  );
}
