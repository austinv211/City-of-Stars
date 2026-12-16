/** Crimson Thirst's identity and data version, shared by its module and slots. */
export const meta = { id: "crimson-thirst", version: 1 };

/** Bundle keys. */
export const HUNGER = "hunger";
export const HEAL = "heal";

/** Hunger's range (decision 0038): frenzy threatens at the top. */
export const HUNGER_MAX = 5;

/** The add-on's one colour: blood, matching its gallery art. */
export const CRIMSON = "oklch(0.62 0.21 25)";

/** What Hunger means right now, in a few words (decision 0075; R12: short). */
export function hungerStatus(hunger: number): string {
  if (hunger >= HUNGER_MAX) return "Frenzy save each turn (DC 15 Wisdom)";
  return hunger >= 3 ? "Hungry" : "Fed";
}
