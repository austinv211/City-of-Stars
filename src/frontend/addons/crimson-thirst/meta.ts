/** Crimson Thirst's identity and data version, shared by its module and slots. */
export const meta = { id: "crimson-thirst", version: 1 };

/** Bundle keys. */
export const HUNGER = "hunger";
export const HEAL = "heal";
export const FRENZY = "frenzy";
export const FEED = "feed";
export const BLOOD = "blood";
/** The campaign signal that plays a vampire's coffin rest (decision 0085). */
export const COFFIN = "coffin";

/** Hunger's range (decision 0038): frenzy threatens at the top. */
export const HUNGER_MAX = 5;

/** The add-on's one colour: blood, matching its gallery art. */
export const CRIMSON = "oklch(0.62 0.21 25)";

/** The frenzy save's DC (R3). */
export const FRENZY_DC = 15;

/** What a frenzied vampire does, and how it ends (decision 0076). */
export const FRENZY_RULE =
  "Attack the nearest creature with blood, and feed fully if you can. It ends when you feed or the DM ends it.";

/** A character's frenzy portrait, if they set one (decision 0080). */
export interface FrenzyArtData {
  art: string | null;
}
export const NO_ART: FrenzyArtData = { art: null };

/** What Hunger means right now, in a few words (decision 0075; R12: short). */
export function hungerStatus(hunger: number, frenzied = false): string {
  if (frenzied) return "Frenzied";
  if (hunger >= HUNGER_MAX)
    return `Frenzy save each turn (DC ${String(FRENZY_DC)} Wisdom)`;
  return hunger >= 3 ? "Hungry" : "Fed";
}
