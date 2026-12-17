import {
  abilityModifier,
  deriveStats,
  finalAbilityScores,
  passiveScore,
  type AbilityScores,
  type CharacterInventoryItem,
  type CharacterWithScores,
} from "../types/character.types";
import {
  carryingCapacity,
  exhaustionSpeedPenalty,
  halfProficiencyBonus,
  hasJackOfAllTrades,
  suggestedAC,
} from "../data/rules2024";
import { resolveSpellcastingAbility } from "../data/dnd2024.constants";
import type { useSheetRules } from "../hooks/useSheetRules";
import { armorKey, computeArmorAC } from "./armorClass";
import { checkModifiers, type CheckModifiers } from "./checkModifiers";

type Rules = ReturnType<typeof useSheetRules>;

const TEN: AbilityScores = {
  strength: 10,
  dexterity: 10,
  constitution: 10,
  intelligence: 10,
  wisdom: 10,
  charisma: 10,
};

/**
 * The character's check, save and skill modifiers, as the sheet rolls them:
 * for a roll answered anywhere in the app (decision 0091).
 */
export function characterChecks(c: CharacterWithScores, rules: Rules): CheckModifiers {
  const { final, derived, joat } = abilityNumbers(c, rules);
  return checkModifiers({
    final,
    proficiencyBonus: derived.proficiencyBonus,
    savingThrowProficiencies: c.saving_throw_proficiencies,
    proficiencies: c.proficiencies,
    jackOfAllTrades: joat,
    exhaustion: c.exhaustion,
    effects: rules.effects,
  });
}

/** Final scores, derived stats, Jack of All Trades and the passive scores. */
function abilityNumbers(c: CharacterWithScores, rules: Rules) {
  const scores = c.ability_scores;
  const final = finalAbilityScores(
    scores ?? TEN,
    scores?.background_bonus_primary,
    scores?.background_bonus_secondary,
  );
  const derived = deriveStats(final, c.level);
  // Jack of All Trades (Bard 2+): half prof on non-proficient ability checks + initiative.
  const joat = hasJackOfAllTrades(c.class, c.level);
  const joatBonus = joat ? halfProficiencyBonus(derived.proficiencyBonus) : 0;
  // Passive scores include proficiency and expertise (SRD: 10 + every modifier).
  const passive = (skill: string) =>
    passiveScore(final, derived.proficiencyBonus, skill, c.proficiencies, joat);
  return {
    final,
    derived,
    joat,
    derivedDisplay: {
      ...derived,
      initiative: derived.initiative + joatBonus + rules.effects.initiative,
    },
    passivePerception: passive("Perception"),
    passiveInvestigation: passive("Investigation"),
    passiveInsight: passive("Insight"),
  };
}

/** AC from equipped armor, and whether the character lacks training for it. */
function armorNumbers(
  c: CharacterWithScores,
  inventory: CharacterInventoryItem[],
  rules: Rules,
  final: AbilityScores,
) {
  const armorByName = new Map(rules.armor.map((a) => [armorKey(a.name), a]));
  const equipped = inventory
    .filter((i) => i.is_equipped)
    .flatMap((i) => armorByName.get(armorKey(i.item_name)) ?? []);
  const armorAC = equipped.length
    ? computeArmorAC(equipped, final, c.class, rules.effects)
    : null;
  // Armor Training: disadvantage on STR/DEX rolls (and can't cast) without it.
  const profs = c.armor_proficiencies.map((p) => p.toLowerCase());
  const body = equipped.find((a) => a.category !== "shield");
  const shield = equipped.find((a) => a.category === "shield");
  const armorNotProficient =
    (!!body && !profs.some((p) => p.includes(body.category))) ||
    (!!shield && !profs.some((p) => p.includes("shield")));
  // Base 10 + DEX, plus Unarmored Defense for Barbarian/Monk.
  return { armorAC, armorNotProficient, acSug: suggestedAC(final, c.class) };
}

/**
 * Effective speed = base − exhaustion penalty, −10 ft for heavy armor whose
 * STR requirement isn't met, capped at 5 ft when over carrying capacity.
 */
function speedNumbers(
  c: CharacterWithScores,
  inventory: CharacterInventoryItem[],
  final: AbilityScores,
  strengthShortfall: number,
) {
  const carried = inventory.reduce((sum, i) => sum + (i.weight ?? 0) * i.quantity, 0);
  const overEncumbered = carried > carryingCapacity(final.strength, c.size);
  const exhaustion = exhaustionSpeedPenalty(c.exhaustion);
  const armorPenalty = strengthShortfall > 0 ? -10 : 0;
  let speed = c.speed + exhaustion + armorPenalty;
  if (overEncumbered) speed = Math.min(speed, 5);
  const reasons = [
    overEncumbered ? "over capacity" : null,
    exhaustion < 0 ? `exhaustion ${String(exhaustion)} ft` : null,
    armorPenalty < 0 ? "heavy armor STR −10 ft" : null,
  ];
  return {
    effectiveSpeed: Math.max(0, speed),
    speedReasons: reasons.filter(Boolean).join(" · "),
  };
}

/** Spellcasting ability, attack bonus and save DC. */
function spellNumbers(
  c: CharacterWithScores,
  final: AbilityScores,
  proficiency: number,
) {
  const spellAbility =
    resolveSpellcastingAbility(c.class, c.spellcasting_ability) ?? null;
  const mod = spellAbility ? abilityModifier(final[spellAbility]) : 0;
  return {
    spellAbility,
    spellAttackMod: spellAbility ? proficiency + mod : 0,
    spellSaveDc: spellAbility ? 8 + proficiency + mod : 0,
  };
}

/** Every number the sheet works out from the character, its kit and the rules. */
export function sheetNumbers(
  c: CharacterWithScores,
  inventory: CharacterInventoryItem[],
  rules: Rules,
) {
  const abilities = abilityNumbers(c, rules);
  const armor = armorNumbers(c, inventory, rules, abilities.final);
  return {
    ...abilities,
    ...armor,
    ...speedNumbers(
      c,
      inventory,
      abilities.final,
      armor.armorAC?.strengthShortfall ?? 0,
    ),
    ...spellNumbers(c, abilities.final, abilities.derived.proficiencyBonus),
  };
}
