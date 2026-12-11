import type { BuiltCharacter } from "@/lib/ruleset/engine";
import { armorKey, computeArmorAC, type ArmorItem } from "../data/rules2024";
import type { AbilityScores } from "../types/character.types";

/**
 * A new character puts on the first body armor and shield in their starting
 * gear, and starts at the AC that gives: Unarmored Defense when there's none.
 * Class starting gear only holds armor the class is proficient with.
 */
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
