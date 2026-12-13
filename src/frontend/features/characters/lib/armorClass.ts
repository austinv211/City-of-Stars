import type { SheetEffects } from "./sheetEffects";
import type { ArmorContent } from "@/lib/ruleset/schema";
import { suggestedAC } from "../data/rules2024";
import { abilityModifier, type AbilityScores } from "../types/character.types";

/**
 * A new character puts on the first body armor and shield in their starting
 * gear, and starts at the AC that gives: Unarmored Defense when there's none.
 * Class starting gear only holds armor the class is proficient with.
 */
const NO_ARMOR_EFFECTS = { armoredAc: 0, armorDexCap: {} };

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
// Effects (decision 0019): `armoredAc` only while body armor is worn (Defense),
// and a raised Dex cap per armor category (Medium Armor Master).
export function computeArmorAC(
  equipped: ArmorItem[],
  final: AbilityScores,
  className: string,
  fx: Pick<SheetEffects, "armoredAc" | "armorDexCap"> = NO_ARMOR_EFFECTS,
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
    const cap =
      body.maxDex != null
        ? Math.max(body.maxDex, fx.armorDexCap[body.category] ?? 0)
        : null;
    const dexPart = body.addDex ? (cap != null ? Math.min(dex, cap) : dex) : 0;
    base = body.baseAc + dexPart + fx.armoredAc;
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

export function startingArmor(
  items: readonly string[],
  table: readonly ArmorItem[],
  final: AbilityScores,
  classKey: string,
  fx: Pick<SheetEffects, "armoredAc" | "armorDexCap"> = NO_ARMOR_EFFECTS,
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
  return { equipped, ac: computeArmorAC(worn, final, classKey, fx).ac };
}
