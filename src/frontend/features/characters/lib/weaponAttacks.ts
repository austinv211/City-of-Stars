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
  /** For the pact weapon, which may use CHA (decision 0021). */
  chaMod?: number;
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

/** The modifier a weapon attacks with: STR, DEX for ranged, the better for finesse. */
function weaponAbility(weapon: WeaponContent, w: Wielder): number {
  if (weapon.tags.includes("finesse")) return Math.max(w.strMod, w.dexMod);
  return weapon.tags.includes("ranged") ? w.dexMod : w.strMod;
}

export function weaponAttack(
  weapon: WeaponContent,
  w: Wielder,
  /** The inventory marks it as the pact weapon (decision 0021). */
  marked = false,
): WeaponAttack {
  // Pact of the Blade bonds with a melee weapon only.
  const pact = marked && !!w.effects.pactWeapon && weapon.tags.includes("melee");
  const abilityMod = pact
    ? Math.max(weaponAbility(weapon, w), w.chaMod ?? -Infinity)
    : weaponAbility(weapon, w);
  const proficient = pact || isProficient(weapon, w.proficiencies);
  const fx = weaponEffects(w.effects, weapon.tags, pact);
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

/**
 * Inventory items that can be the pact weapon: melee weapons, offered only to
 * a character with Pact of the Blade (decision 0021). Null when there's none.
 */
export function pactWeaponItems(
  items: readonly { id: string; item_name: string }[],
  weapons: readonly WeaponContent[],
  effects: SheetEffects,
): ReadonlySet<string> | null {
  if (!effects.pactWeapon) return null;
  const byName = new Map(weapons.map((w) => [norm(w.name), w]));
  return new Set(
    items
      .filter((i) => weaponFor(i.item_name, byName)?.tags.includes("melee"))
      .map((i) => i.id),
  );
}

/** One attack per distinct weapon in the inventory, in inventory order. */
export function weaponAttacks(
  items: readonly { item_name: string; is_pact_weapon?: boolean | null }[],
  weapons: readonly WeaponContent[],
  wielder: Wielder,
): WeaponAttack[] {
  const byName = new Map(weapons.map((w) => [norm(w.name), w]));
  const seen = new Set<string>();
  const out: WeaponAttack[] = [];
  // The pact weapon first, so a second copy of it doesn't hide its row.
  const ordered = [...items].sort(
    (a, b) => Number(!!b.is_pact_weapon) - Number(!!a.is_pact_weapon),
  );
  for (const { item_name, is_pact_weapon } of ordered) {
    const weapon = weaponFor(item_name, byName);
    if (!weapon || seen.has(weapon.key)) continue;
    seen.add(weapon.key);
    out.push(weaponAttack(weapon, wielder, !!is_pact_weapon));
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
