import type { Combatant } from "@/addons/sdk";

/**
 * Feeding's numbers (decisions 0038, 0082). The database applies them; the
 * player's screen shows the same before it asks.
 */

/** The sizes a player picks from when the victim has none. */
export const SIZE_CHOICES = [
  { label: "Tiny or Small", size: "Small" },
  { label: "Medium", size: "Medium" },
  { label: "Large or bigger", size: "Large" },
] as const;

/** The most Hunger a whole feed on a victim of this size takes. */
export function feedLimit(size: string): number {
  if (size === "Tiny" || size === "Small") return 1;
  return size === "Medium" ? 2 : 3;
}

export const limitText = (limit: number) =>
  limit === 1 ? "Light only" : `Up to ${String(limit)} Hunger`;

/** What drinking deep takes after the light feed's 1. */
export const deepTakes = (limit: number, hunger: number) => Math.min(limit - 1, hunger);

/** The save to stop before a light feed becomes deep. */
export const stopDc = (hunger: number) => 10 + hunger;

export const stopWithDisadvantage = (hp: number, hpMax: number) => hp < hpMax / 2;

/** Who in the fight the vampire can feed on: not themself, nobody down. */
export function victimsIn(combatants: Combatant[], characterId: string): Combatant[] {
  return combatants.filter((c) => c.characterId !== characterId && c.hpCurrent > 0);
}
