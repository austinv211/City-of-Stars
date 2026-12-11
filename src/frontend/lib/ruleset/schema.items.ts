import { z } from "zod";
import { Ability, ContentKey, Source } from "./schema.shared";

/** Lookup kinds and equipment (decision 0012); re-exported from schema.ts. */

export const Lookup = z.object({
  key: ContentKey,
  name: z.string(),
  kind: z.enum(["tool", "language", "weapon", "skill"]),
  category: z.string(),
  source: Source,
  /** Weapons: their mastery property. Skills: governing ability. */
  mastery: z.string().optional(),
  /** Weapons: "simple", "martial", "melee", "ranged", plus property tags such as "martial-finesse". */
  tags: z.array(z.string()).default([]),
  ability: Ability.optional(),
});

const Dice = z.string().regex(/^\d+d\d+$|^1$/);

/** A weapon's attack: damage, and the properties that change how it's rolled. */
export const Weapon = Lookup.extend({
  kind: z.literal("weapon"),
  damage: z.object({ dice: Dice, type: z.string() }),
  /** Two-handed damage die for Versatile weapons. */
  versatile: Dice.optional(),
  /** Feet, for Ammunition and Thrown weapons. */
  range: z.object({ normal: z.number(), long: z.number() }).optional(),
  /** As the table prints them, e.g. "Thrown (Range 20/60)". */
  properties: z.array(z.string()).default([]),
  weight: z.string(),
  cost: z.string(),
});

/** Tools: the SRD lists most with a weight and cost; variants only a cost. */
export const Tool = Lookup.extend({
  kind: z.literal("tool"),
  weight: z.string().optional(),
  cost: z.string().optional(),
});

export const Armor = z.object({
  kind: z.literal("armor"),
  key: ContentKey,
  name: z.string(),
  category: z.enum(["light", "medium", "heavy", "shield"]),
  /** AC for body armor; the bonus for a shield. */
  baseAc: z.number(),
  addDex: z.boolean(),
  /** Cap on the Dexterity bonus; null when uncapped or not added. */
  maxDex: z.number().nullable(),
  /** Strength score needed to avoid the Speed penalty; 0 for none. */
  strength: z.number(),
  stealthDisadvantage: z.boolean(),
  weight: z.string(),
  cost: z.string(),
  source: Source,
});

/** Adventuring gear, packs and other items with no stats of their own. */
export const Gear = z.object({
  kind: z.literal("gear"),
  key: ContentKey,
  name: z.string(),
  summary: z.string(),
  weight: z.string(),
  cost: z.string(),
  /** Packs: the items inside, as written ("10 Candles"). */
  contents: z.array(z.string()).optional(),
  source: Source,
});
