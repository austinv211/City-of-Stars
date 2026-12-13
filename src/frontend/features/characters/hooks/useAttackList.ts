import { useMemo } from "react";
import {
  abilityModifier,
  deriveStats,
  finalAbilityScores,
  type CharacterAttack,
  type CharacterInventoryItem,
  type CharacterWithScores,
} from "../types/character.types";
import {
  asCharacterAttack,
  weaponAttacks,
  withWeaponAttacks,
} from "../lib/weaponAttacks";
import { formAttacks } from "../lib/shapeShift";
import { useSheetRules } from "./useSheetRules";

/**
 * A character's attacks as everyone sees them: a live row for each weapon
 * they carry (decision 0013), then their stored attacks.
 */
export function useAttackList(
  character: CharacterWithScores | null,
  stored: readonly CharacterAttack[],
  inventory: readonly CharacterInventoryItem[],
): CharacterAttack[] {
  const rules = useSheetRules(character);
  return useMemo(() => {
    if (!character) return [];
    // Shape-shifted, the form's attacks replace the character's (decision 0020).
    if (rules.form) return formAttacks(rules.form, character.id);
    // A panel switching characters can briefly hold the last one's rows.
    const own = <T extends { character_id: string }>(rows: readonly T[]) =>
      rows.filter((r) => r.character_id === character.id);
    const scores = character.ability_scores;
    if (!scores) return own(stored);
    const final = finalAbilityScores(
      scores,
      scores.background_bonus_primary,
      scores.background_bonus_secondary,
    );
    const live = weaponAttacks(own(inventory), rules.weapons, {
      strMod: abilityModifier(final.strength),
      dexMod: abilityModifier(final.dexterity),
      chaMod: abilityModifier(final.charisma),
      proficiencyBonus: deriveStats(final, character.level).proficiencyBonus,
      proficiencies: character.weapon_proficiencies,
      masteries: rules.masteries,
      effects: rules.effects,
    }).map((row) => asCharacterAttack(row, character.id));
    return withWeaponAttacks(own(stored), live);
  }, [character, stored, inventory, rules]);
}
