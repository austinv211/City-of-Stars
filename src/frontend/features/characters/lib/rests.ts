import type { Character } from "../types/character.types";

type RestInput = Pick<
  Character,
  "level" | "hp_max" | "hit_dice_current" | "exhaustion"
>;

/**
 * What a 2024 Long Rest resets on the character row: all HP, all Hit Point
 * Dice, death saves, one level of Exhaustion, and the homebrew Will of the
 * Void gauge. Spell slots and resources are reset separately.
 */
export function longRestChanges(c: RestInput) {
  return {
    hp_current: c.hp_max,
    hit_dice_current: c.level,
    death_save_successes: 0,
    death_save_failures: 0,
    exhaustion: Math.max(0, c.exhaustion - 1),
    will_of_void: 0,
  };
}
