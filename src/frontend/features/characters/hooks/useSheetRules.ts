import { useMemo } from "react";
import { buildCharacter } from "@/lib/ruleset/engine";
import { armoredAcBonus } from "../lib/armorClass";
import { equipmentCatalog } from "../lib/equipmentCatalog";
import { proficiencyOptions, type ProficiencyOptions } from "../lib/grantLabels";
import { characterBuild } from "../lib/holdings";
import { preparedOutsideLimit } from "../lib/preparedLimit";
import type { CharacterWithScores } from "../types/character.types";
import { useRuleset } from "./useRuleset";

const NONE = new Set<string>();
const NO_OPTIONS: ProficiencyOptions = {
  armor: [],
  weapons: [],
  tools: [],
  languages: [],
};

/**
 * What the rules engine says about a sheet, for the panels that read it.
 * Characters the rules don't know get the neutral answers.
 */
export function useSheetRules(character: CharacterWithScores | null) {
  const { ruleset } = useRuleset();
  return useMemo(() => {
    const content = {
      /** 2024 armor, for the AC worked out from equipped items. */
      armor: ruleset?.all("armor") ?? [],
      /** 2024 weapons, for the attacks worked out from the inventory. */
      weapons: ruleset?.all("weapon") ?? [],
      /** Weapons, armor and gear, for the item and attack pickers. */
      catalog: ruleset ? equipmentCatalog(ruleset) : [],
      /** 2024 spells, for the spell picker. */
      spells: ruleset?.all("spell") ?? [],
      /** Suggestions for the Proficiencies pickers. */
      proficiencyOptions: ruleset ? proficiencyOptions(ruleset) : NO_OPTIONS,
    };
    const build = ruleset && character ? characterBuild(ruleset, character) : null;
    if (!ruleset || !build) {
      return {
        ...content,
        preparedOutsideLimit: NONE,
        armoredAcBonus: 0,
        masteries: NONE,
        rangedAttackBonus: 0,
      };
    }
    const built = buildCharacter(ruleset, build.selection, build.decisions);
    return {
      ...content,
      /** Spells a rule keeps prepared, by lower-cased name. */
      preparedOutsideLimit: preparedOutsideLimit(ruleset, built),
      /** AC added while wearing armor (Defense). */
      armoredAcBonus: armoredAcBonus(built),
      /** Weapon keys whose mastery the character has. */
      masteries: new Set(Object.keys(built.weaponMasteries)),
      /** Archery's +2 to ranged attack rolls. */
      rangedAttackBonus: built.feats.some((f) => f.key === "archery") ? 2 : 0,
    };
  }, [ruleset, character]);
}
