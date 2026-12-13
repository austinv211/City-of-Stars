import type { WeaponContent } from "@/lib/ruleset/schema";
import type { CharacterAttack } from "../types/character.types";
import { weaponEffects, type SheetEffects } from "./sheetEffects";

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
  /** Effect grants: Archery, Dueling, riders (decision 0019). */
  effects: SheetEffects;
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
  /** Riders and situational bonuses from effects, shown with the attack. */
  notes: string[];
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
  const fx = weaponEffects(w.effects, weapon.tags);
  return {
    key: weapon.key,
    name: weapon.name,
    proficient,
    bonus: abilityMod + (proficient ? w.proficiencyBonus : 0) + fx.attack,
    dice: weapon.damage.dice,
    damageMod: abilityMod + fx.damage,
    notes: fx.notes,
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
  const unarmed = unarmedAttack(wielder);
  return unarmed ? [...out, unarmed] : out;
}

/**
 * Unarmed Strike gets a row once an effect gives it a damage die (Unarmed
 * Fighting, Tavern Brawler); without one it's a flat 1 + Str, left to the table.
 */
export function unarmedAttack(w: Wielder): WeaponAttack | null {
  const unarmed = w.effects.unarmed;
  if (!unarmed) return null;
  return {
    key: "unarmed-strike",
    name: "Unarmed Strike",
    proficient: true,
    bonus: w.strMod + w.proficiencyBonus,
    dice: unarmed.die,
    damageMod: w.strMod,
    damageType: "Bludgeoning",
    properties: [],
    notes: unarmed.dieFree
      ? [`${unarmed.dieFree} with no weapon or Shield in hand`]
      : [],
  };
}

const sidesOf = (dice: string) => Number(/d(\d+)$/.exec(dice)?.[1] ?? 1);
const countOf = (dice: string) => Number(/^(\d+)/.exec(dice)?.[1] ?? 1);

/**
 * A live row in the sheet's attack shape, so the encounter can roll it. Its
 * numbers are already worked out (`derived`); there's no stored row to edit.
 * A flat-damage weapon (Blowgun's "1") becomes 1d1.
 */
export function asCharacterAttack(
  row: WeaponAttack,
  characterId: string,
): CharacterAttack {
  const has = (property: string) =>
    row.properties.some((p) => p.toLowerCase().startsWith(property));
  return {
    id: `weapon:${row.key}`,
    character_id: characterId,
    name: row.name,
    attack_modifier: row.bonus,
    dice_count: countOf(row.dice),
    dice_sides: sidesOf(row.dice),
    damage_modifier: row.damageMod,
    damage_type: row.damageType,
    is_ranged: has("ammunition"),
    is_spell: false,
    is_finesse: has("finesse"),
    is_thrown: has("thrown"),
    is_light: has("light"),
    mastery: row.mastery ?? null,
    versatile_sides: row.versatile ? sidesOf(row.versatile) : null,
    notes: [...row.properties, ...row.notes].join(", ") || null,
    derived: true,
  };
}

/** Live weapon rows first, then stored attacks they don't already cover. */
export function withWeaponAttacks(
  stored: readonly CharacterAttack[],
  live: readonly CharacterAttack[],
): CharacterAttack[] {
  const covered = new Set(live.map((a) => a.name.toLowerCase()));
  return [...live, ...stored.filter((a) => !covered.has(a.name.toLowerCase()))];
}
