import type { Ability } from "@/core/lib/mechanics";
import type { ActionCategory } from "../types/encounter.types";

export type SlotCategory = Exclude<ActionCategory, "free">;

const SLOTS: readonly string[] = ["action", "bonus", "reaction"];

/**
 * A character's campaign abilities by encounter slot (R8). Free abilities
 * spend nothing, so they stay on the sheet; DM-only ones show to the DM.
 * One that takes a form is drawn by its add-on (decision 0060).
 */
export function abilitiesBySlot(
  abilities: Ability[],
  characterId: string,
  isDM: boolean,
): Partial<Record<SlotCategory, Ability[]>> {
  const bySlot: Partial<Record<SlotCategory, Ability[]>> = {};
  for (const a of abilities) {
    const usable =
      a.enabled &&
      !a.transforms &&
      a.slot !== null &&
      SLOTS.includes(a.slot) &&
      (a.all_characters || a.character_ids.includes(characterId)) &&
      (isDM || a.who !== "dm");
    if (usable) (bySlot[a.slot as SlotCategory] ??= []).push(a);
  }
  return bySlot;
}
