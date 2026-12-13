import { z } from "zod";
import { Ability } from "./schema.shared";

/** Fixed grants: things a character simply has (decisions 0003, 0019). */

/** Things a character can simply have. */
export const FIXED_GRANT_TYPES = [
  "skill",
  "expertise",
  "save",
  "tool",
  "armor",
  "weapon",
  "language",
  "feat",
  "spell",
  "feature",
  /** value "walk" sets walking speed, "walk-bonus" adds to it, others (climb, swim, fly) are separate modes. */
  "speed",
  "size",
  "sense",
  "resistance",
  "equipment",
  "resource",
  "weapon-mastery",
  "ability",
  "hp-per-level",
  /** A flat Hit Point maximum increase (Boon of Fortitude). */
  "hp-bonus",
  /** A modifier the sheet applies; `value` is one of EFFECT_KINDS (decision 0019). */
  "effect",
] as const;

/** What an `effect` grant changes on the sheet (decision 0019). */
export const EFFECT_KINDS = [
  /** AC while wearing armor (`when: "armored"`), e.g. Defense. */
  "ac",
  /** Raises the Dexterity cap of `armor` (medium) to `amount`. */
  "armor-dex-cap",
  /** Attack rolls with weapons carrying any of `weapons` (tags). */
  "attack",
  /** Damage rolls with weapons carrying any of `weapons` (tags). */
  "damage",
  "initiative",
  /** Adds `ability` (at least `min`) to checks with `skills`. */
  "check",
  /** Adds `ability` to damage of `spells`, `spellsFrom`, `classCantrips` or `damageType`. */
  "spell-damage",
  /** The ability the same source's spells are cast with. */
  "casting-ability",
  /** A `mode` (climb, swim) speed equal to walking speed. */
  "speed-as-walk",
  /** The Unarmed Strike's damage die, and `dieFree` with no weapon or shield held. */
  "unarmed-die",
  /** Extra `die` of `damageType` once per turn on a weapon hit (Divine Strike). */
  "attack-rider",
  /** Adds `amount` feet to the range of `spellsFrom` spells (Eldritch Spear). */
  "spell-range",
  /**
   * The weapon marked as the pact weapon (Pact of the Blade): proficient,
   * `ability` for attack and damage when higher, and `damageType` it may deal.
   */
  "pact-weapon",
  /** Attacks twice with the Attack action using weapons with `weapons` tags (Thirsting Blade). */
  "extra-attack",
] as const;

export const levelField = z.number().int().min(1).max(20).optional();

export const FixedGrant = z
  .object({
    type: z.enum(FIXED_GRANT_TYPES),
    /** Skill/tool/feat/spell key, feature name, sense name, etc. */
    value: z.string(),
    /** Numeric payload: speed in feet, sense range, ability increase, resource max. */
    amount: z.number().optional(),
    /** Character level (or class level for class grants) it arrives at. Default 1. */
    level: levelField,
    /** For features: a short summary in our own words. */
    summary: z.string().optional(),
    /** For spells: always prepared, and the ability used to cast it. */
    alwaysPrepared: z.boolean().optional(),
    /**
     * Resources and effects: "pb" makes the amount the Proficiency Bonus;
     * "level" multiplies `amount` by the character level.
     */
    per: z.enum(["pb", "level"]).optional(),
    // ── Effect fields (decision 0019) ──
    ability: Ability.optional(),
    /** The ability a sibling choice (by id) picked. */
    abilityFrom: z.string().optional(),
    skills: z.array(z.string()).optional(),
    min: z.number().int().optional(),
    weapons: z.array(z.string()).optional(),
    when: z.literal("armored").optional(),
    armor: z.string().optional(),
    spells: z.array(z.string()).optional(),
    /** The spells a sibling choice (by id) picked. */
    spellsFrom: z.string().optional(),
    classCantrips: z.string().optional(),
    damageType: z.string().optional(),
    mode: z.string().optional(),
    die: z.string().optional(),
    dieFree: z.string().optional(),
    /**
     * Casting ability: "owner" covers the spells of whatever owns the choice
     * this option sits in (a lineage's spells), not just this option's.
     */
    scope: z.literal("owner").optional(),
  })
  .refine(
    (g) => g.type !== "effect" || (EFFECT_KINDS as readonly string[]).includes(g.value),
    { error: "unknown effect kind" },
  );
export type FixedGrant = z.infer<typeof FixedGrant>;
