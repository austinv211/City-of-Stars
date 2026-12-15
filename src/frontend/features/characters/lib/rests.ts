import type { Character } from "../types/character.types";

type RestInput = Pick<
  Character,
  "level" | "hp_max" | "hit_dice_current" | "exhaustion"
>;

/**
 * What a 2024 Long Rest resets on the character row: all HP, all Hit Point
 * Dice, death saves and one level of Exhaustion, and any form ends (a Wild
 * Shape form lasts at most 10 hours; decision 0054). Spell slots, resources and
 * campaign meters (through the campaign's rest triggers) are reset separately.
 */
export function longRestChanges(c: RestInput) {
  return {
    hp_current: c.hp_max,
    hit_dice_current: c.level,
    death_save_successes: 0,
    death_save_failures: 0,
    exhaustion: Math.max(0, c.exhaustion - 1),
    transformation: null,
  };
}
