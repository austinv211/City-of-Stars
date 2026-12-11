import { useMemo } from "react";
import { buildCharacter } from "@/lib/ruleset/engine";
import { armoredAcBonus } from "../lib/armorClass";
import { characterBuild } from "../lib/holdings";
import { preparedOutsideLimit } from "../lib/preparedLimit";
import type { CharacterWithScores } from "../types/character.types";
import { useRuleset } from "./useRuleset";

const NONE = new Set<string>();

/**
 * What the rules engine says about a sheet, for the panels that read it.
 * Characters the rules don't know get the neutral answers.
 */
export function useSheetRules(character: CharacterWithScores) {
  const { ruleset } = useRuleset();
  return useMemo(() => {
    const build = ruleset ? characterBuild(ruleset, character) : null;
    const armor = ruleset?.all("armor") ?? [];
    if (!ruleset || !build) return { armor, preparedOutsideLimit: NONE, armoredAcBonus: 0 };
    const built = buildCharacter(ruleset, build.selection, build.decisions);
    return {
      /** 2024 armor, for the AC worked out from equipped items. */
      armor,
      /** Spells a rule keeps prepared, by lower-cased name. */
      preparedOutsideLimit: preparedOutsideLimit(ruleset, built),
      /** AC added while wearing armor (Defense). */
      armoredAcBonus: armoredAcBonus(built),
    };
  }, [ruleset, character]);
}
