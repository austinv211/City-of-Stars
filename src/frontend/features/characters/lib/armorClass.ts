import type { BuiltCharacter } from "@/lib/ruleset/engine";
import type { ArmorContent } from "@/lib/ruleset/schema";
import { suggestedAC } from "../data/rules2024";
import { abilityModifier, type AbilityScores } from "../types/character.types";

/**
 * A new character puts on the first body armor and shield in their starting
 * gear, and starts at the AC that gives: Unarmored Defense when there's none.
 * Class starting gear only holds armor the class is proficient with.
 */
// ── Armor-based AC (from the ruleset's armor content) ─────────────────────────
export type ArmorItem = Pick<
  ArmorContent,
  | "name"
  | "category"
  | "baseAc"
  | "addDex"
  | "maxDex"
  | "strength"
  | "stealthDisadvantage"
>;

export interface ComputedAC {
  ac: number;
  label: string;
  stealthDisadvantage: boolean;
  strengthShortfall: number; // >0 = STR below the armor's requirement (heavy armor: −10 ft speed)
}

/** Matches an inventory name to an armor entry ("Leather" = "Leather Armor"). */
export const armorKey = (name: string) =>
  name
    .toLowerCase()
    .replace(/\barmou?r\b/g, "")
    .replace(/\s+/g, " ")
    .trim();

// AC from equipped armor: body armor base + capped Dex, plus shield; falls back
// to Unarmored Defense (10 + DEX, or Barbarian/Monk variants) when no body armor.
// `armoredBonus` is added only while body armor is worn (the Defense style).
export function computeArmorAC(
  equipped: ArmorItem[],
  final: AbilityScores,
  className: string,
  armoredBonus = 0,
): ComputedAC {
  const dex = abilityModifier(final.dexterity);
  const body = equipped.find((a) => a.category !== "shield");
  const shield = equipped.find((a) => a.category === "shield");
  const shieldBonus = shield ? shield.baseAc : 0;

  let base: number;
  let label: string;
  let stealth = false;
  let strShortfall = 0;

  if (body) {
    const dexPart = body.addDex
      ? body.maxDex != null
        ? Math.min(dex, body.maxDex)
        : dex
      : 0;
    base = body.baseAc + dexPart + armoredBonus;
    label = body.name;
    stealth = body.stealthDisadvantage;
    if (body.strength > 0 && final.strength < body.strength) {
      strShortfall = body.strength - final.strength;
    }
  } else {
    const sug = suggestedAC(final, className);
    base = sug.unarmoredValue ?? sug.base;
    label = sug.unarmoredLabel ?? "Unarmored";
  }

  return {
    ac: base + shieldBonus,
    label: shield ? `${label} + Shield` : label,
    stealthDisadvantage: stealth,
    strengthShortfall: strShortfall,
  };
}

/** AC the build adds while wearing armor: the Defense fighting style's +1. */
export function armoredAcBonus(built: BuiltCharacter): number {
  return built.feats.some((f) => f.key === "defense") ? 1 : 0;
}

export function startingArmor(
  items: readonly string[],
  table: readonly ArmorItem[],
  final: AbilityScores,
  classKey: string,
  armoredBonus = 0,
): { equipped: string[]; ac: number } {
  const byKey = new Map(table.map((a) => [armorKey(a.name), a]));
  const worn: ArmorItem[] = [];
  const equipped: string[] = [];
  for (const item of items) {
    const armor = byKey.get(armorKey(item));
    const isShield = armor?.category === "shield";
    if (!armor || worn.some((w) => (w.category === "shield") === isShield)) continue;
    worn.push(armor);
    equipped.push(item);
  }
  return { equipped, ac: computeArmorAC(worn, final, classKey, armoredBonus).ac };
}
