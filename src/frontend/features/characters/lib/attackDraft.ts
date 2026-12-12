/** A hand-made attack being filled in (homebrew weapons, unarmed strikes, special abilities). */

export const DAMAGE_TYPES = [
  "slashing",
  "piercing",
  "bludgeoning",
  "fire",
  "cold",
  "lightning",
  "poison",
  "acid",
  "psychic",
  "radiant",
  "necrotic",
  "thunder",
  "force",
];
export const DICE_SIDES = [4, 6, 8, 10, 12];

export interface AttackDraft {
  name: string;
  attack_modifier: number;
  dice_count: number;
  dice_sides: number;
  damage_modifier: number;
  damage_type: string;
  is_ranged: boolean;
  is_spell: boolean;
  is_finesse: boolean;
  is_thrown: boolean;
  is_light: boolean;
  mastery: string;
  versatile_sides: number;
  notes: string;
}

export const BLANK_ATTACK: AttackDraft = {
  name: "",
  attack_modifier: 0,
  dice_count: 1,
  dice_sides: 6,
  damage_modifier: 0,
  damage_type: "slashing",
  is_ranged: false,
  is_spell: false,
  is_finesse: false,
  is_thrown: false,
  is_light: false,
  mastery: "",
  versatile_sides: 0,
  notes: "",
};
