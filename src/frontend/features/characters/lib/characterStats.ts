import { resolveSpellcastingAbility } from "../data/dnd2024.constants";
import { abilityModifier } from "@/lib/abilityScore";
import type {
  AbilityName,
  AbilityScores,
  CharacterProficiency,
  CharacterAttack,
  CharacterWithScores,
  DerivedStats,
} from "../types/character.types";

/** Sheet maths: skill and passive scores, derived stats, live attack rolls. */

// Skill → governing ability (2024 SRD). Single source of truth for skill and
// passive-score math across the sheet, encounter quick-ref, and creation wizard.
export const SKILL_ABILITIES: Record<string, AbilityName> = {
  Acrobatics: "dexterity",
  "Animal Handling": "wisdom",
  Arcana: "intelligence",
  Athletics: "strength",
  Deception: "charisma",
  History: "intelligence",
  Insight: "wisdom",
  Intimidation: "charisma",
  Investigation: "intelligence",
  Medicine: "wisdom",
  Nature: "intelligence",
  Perception: "wisdom",
  Performance: "charisma",
  Persuasion: "charisma",
  Religion: "intelligence",
  "Sleight of Hand": "dexterity",
  Stealth: "dexterity",
  Survival: "wisdom",
};

// Total skill check bonus: ability modifier + proficiency (doubled for expertise).
// When halfProficiency is set (Bard Jack of All Trades), a non-proficient skill
// instead gains half the proficiency bonus (rounded down).
export function skillBonus(
  finalScores: AbilityScores,
  proficiencyBonus: number,
  skill: string,
  proficiencies: readonly Pick<CharacterProficiency, "skill" | "is_expertise">[],
  halfProficiency = false,
): number {
  // Homebrew skills have no entry.
  const ability = SKILL_ABILITIES[skill] as AbilityName | undefined;
  const abilityMod = ability ? abilityModifier(finalScores[ability]) : 0;
  const prof = proficiencies.find((p) => p.skill === skill);
  let profBonus = prof
    ? prof.is_expertise
      ? proficiencyBonus * 2
      : proficiencyBonus
    : 0;
  if (!prof && halfProficiency) profBonus = Math.floor(proficiencyBonus / 2);
  return abilityMod + profBonus;
}

// Passive score = 10 + the full skill bonus (includes proficiency/expertise).
export function passiveScore(
  finalScores: AbilityScores,
  proficiencyBonus: number,
  skill: string,
  proficiencies: readonly Pick<CharacterProficiency, "skill" | "is_expertise">[],
  halfProficiency = false,
): number {
  return (
    10 +
    skillBonus(finalScores, proficiencyBonus, skill, proficiencies, halfProficiency)
  );
}

// Cantrip damage dice scale with character (not class) level at 5/11/17 (2024 SRD).
// Returns the number of times the base damage dice are rolled.
export function cantripDiceMultiplier(characterLevel: number): number {
  if (characterLevel >= 17) return 4;
  if (characterLevel >= 11) return 3;
  if (characterLevel >= 5) return 2;
  return 1;
}

export function deriveStats(scores: AbilityScores, level: number): DerivedStats {
  const modifiers: AbilityScores = {
    strength: abilityModifier(scores.strength),
    dexterity: abilityModifier(scores.dexterity),
    constitution: abilityModifier(scores.constitution),
    intelligence: abilityModifier(scores.intelligence),
    wisdom: abilityModifier(scores.wisdom),
    charisma: abilityModifier(scores.charisma),
  };
  return {
    proficiencyBonus: Math.floor((level - 1) / 4) + 2,
    initiative: modifiers.dexterity,
    modifiers,
  };
}

export function finalAbilityScores(
  scores: AbilityScores,
  primary: AbilityName | null | undefined,
  secondary: AbilityName | null | undefined,
): AbilityScores {
  const result = { ...scores };
  if (primary) result[primary] = result[primary] + 2;
  // The 2024 background rules give +2/+1 across two DIFFERENT abilities (or
  // +1 to three). Nothing stopped a caller passing the same ability twice,
  // which silently produced +3 -- and flowed straight into attack rolls,
  // save DCs and AC via deriveStats.
  if (secondary && secondary !== primary) {
    result[secondary] = result[secondary] + 1;
  }
  return result;
}

export interface AttackRoll {
  attackMod: number;
  damageMod: number;
  diceCount: number;
}

// Live attack/damage modifiers and (cantrip-scaled) dice count from current
// character stats — the single source of truth shared by the encounter action
// panel (which rolls) and the quick-reference panel (which displays).
// Melee → STR, ranged → DEX, spell → spellcasting ability. Falls back to the
// values stored on the attack when the character has no ability scores.
export function computeAttackRoll(
  character: CharacterWithScores,
  attack: Pick<
    CharacterAttack,
    | "attack_modifier"
    | "damage_modifier"
    | "dice_count"
    | "is_ranged"
    | "is_spell"
    | "is_finesse"
    | "is_thrown"
    | "derived"
  >,
): AttackRoll {
  const scores = character.ability_scores;
  if (!scores || attack.derived) {
    return {
      attackMod: attack.attack_modifier,
      damageMod: attack.damage_modifier,
      diceCount: attack.dice_count,
    };
  }
  const final = finalAbilityScores(
    scores,
    scores.background_bonus_primary,
    scores.background_bonus_secondary,
  );
  const { proficiencyBonus } = deriveStats(final, character.level);

  if (attack.is_spell) {
    const ability = resolveSpellcastingAbility(
      character.class,
      character.spellcasting_ability,
    );
    const abilityMod = ability ? abilityModifier(final[ability]) : 0;
    return {
      attackMod: abilityMod + proficiencyBonus,
      damageMod: attack.damage_modifier,
      diceCount: attack.dice_count * cantripDiceMultiplier(character.level),
    };
  }

  // Finesse weapons use the higher of STR/DEX. Thrown weapons use the melee
  // ability (STR) even at range, so only a non-thrown ranged weapon uses DEX.
  const strMod = abilityModifier(final.strength);
  const dexMod = abilityModifier(final.dexterity);
  const abilityMod = attack.is_finesse
    ? Math.max(strMod, dexMod)
    : attack.is_ranged && !attack.is_thrown
      ? dexMod
      : strMod;
  return {
    attackMod: abilityMod + proficiencyBonus,
    damageMod: abilityMod,
    diceCount: attack.dice_count,
  };
}
