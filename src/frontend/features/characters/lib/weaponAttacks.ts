import type { WeaponContent } from "@/lib/ruleset/schema";

/**
 * Decision 0013: every weapon in the inventory is an attack, worked out from
 * the 2024 weapon table on render rather than stored.
 */

export interface Wielder {
  strMod: number;
  dexMod: number;
  proficiencyBonus: number;
  /** Stored weapon proficiencies: "Simple Weapons", a weapon name, or a tag such as "martial-finesse". */
  proficiencies: readonly string[];
  /** Keys of the weapons whose mastery the character has. */
  masteries: ReadonlySet<string>;
  /** Archery: added to attack rolls with ranged weapons. */
  rangedAttackBonus: number;
}

export interface WeaponAttack {
  key: string;
  name: string;
  proficient: boolean;
  bonus: number;
  dice: string;
  damageMod: number;
  damageType: string;
  versatile?: string;
  range?: { normal: number; long: number };
  mastery?: string;
  properties: string[];
}

const norm = (s: string) => s.trim().toLowerCase();

/** "Javelins" and "javelin" are both a Javelin. */
function weaponFor(item: string, byName: Map<string, WeaponContent>) {
  const n = norm(item);
  return (
    byName.get(n) ?? byName.get(n.replace(/s$/, "")) ?? byName.get(n.replace(/es$/, ""))
  );
}

function isProficient(weapon: WeaponContent, proficiencies: readonly string[]) {
  return proficiencies.some((p) => {
    const label = norm(p);
    const tag = label.replace(/ weapons$/, "");
    return (
      label === norm(weapon.name) ||
      label === `${norm(weapon.name)}s` ||
      weapon.tags.includes(tag)
    );
  });
}

export function weaponAttack(weapon: WeaponContent, w: Wielder): WeaponAttack {
  const ranged = weapon.tags.includes("ranged");
  const finesse = weapon.tags.includes("finesse");
  let abilityMod = ranged ? w.dexMod : w.strMod;
  if (finesse) abilityMod = Math.max(w.strMod, w.dexMod);
  const proficient = isProficient(weapon, w.proficiencies);
  return {
    key: weapon.key,
    name: weapon.name,
    proficient,
    bonus:
      abilityMod +
      (proficient ? w.proficiencyBonus : 0) +
      (ranged ? w.rangedAttackBonus : 0),
    dice: weapon.damage.dice,
    damageMod: abilityMod,
    damageType: weapon.damage.type,
    ...(weapon.versatile && { versatile: weapon.versatile }),
    ...(weapon.range && { range: weapon.range }),
    ...(w.masteries.has(weapon.key) && weapon.mastery && { mastery: weapon.mastery }),
    properties: weapon.properties,
  };
}

/** One attack per distinct weapon in the inventory, in inventory order. */
export function weaponAttacks(
  items: readonly { item_name: string }[],
  weapons: readonly WeaponContent[],
  wielder: Wielder,
): WeaponAttack[] {
  const byName = new Map(weapons.map((w) => [norm(w.name), w]));
  const seen = new Set<string>();
  const out: WeaponAttack[] = [];
  for (const { item_name } of items) {
    const weapon = weaponFor(item_name, byName);
    if (!weapon || seen.has(weapon.key)) continue;
    seen.add(weapon.key);
    out.push(weaponAttack(weapon, wielder));
  }
  return out;
}
