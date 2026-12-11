import { z } from "zod";

/**
 * One schema for every kind of ruleset content (decision 0002). Content files
 * under content/rulesets/ are validated against it in tests, and rows read
 * from ruleset_content are parsed with it at runtime.
 */

export const ABILITIES = [
  "strength",
  "dexterity",
  "constitution",
  "intelligence",
  "wisdom",
  "charisma",
] as const;
export const Ability = z.enum(ABILITIES);
export type Ability = z.infer<typeof Ability>;

export const Source = z.object({
  /** e.g. "SRD 5.2.1", "PHB 2024". */
  book: z.string(),
  section: z.string().optional(),
  urls: z.array(z.url()).default([]),
  /** "single" when only one source supports it (decision 0004). */
  confidence: z.enum(["srd", "confirmed", "single"]),
  notes: z.string().optional(),
});
export type Source = z.infer<typeof Source>;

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
] as const;

const levelField = z.number().int().min(1).max(20).optional();

export const FixedGrant = z.object({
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
});
export type FixedGrant = z.infer<typeof FixedGrant>;

/** What a choice picks from. Exactly one filter per choice. */
export const ChoiceFrom = z.union([
  z.object({ list: z.array(z.string()).min(1) }),
  z.object({ skills: z.literal("any") }),
  z.object({ proficientSkills: z.literal(true) }),
  z.object({ tools: z.object({ category: z.string() }) }),
  z.object({
    languages: z.union([z.literal("any"), z.object({ category: z.string() })]),
  }),
  z.object({
    feats: z.object({ category: z.union([z.string(), z.array(z.string()).min(1)]) }),
  }),
  z.object({
    spells: z.object({
      /** One class spell list, or several (e.g. Magical Discoveries). */
      list: z.union([z.string(), z.array(z.string()).min(1)]),
      level: z.number().int().min(0).max(9).optional(),
      minLevel: z.number().int().min(0).max(9).optional(),
      maxLevel: z.number().int().min(0).max(9).optional(),
      school: z.array(z.string()).optional(),
      ritual: z.boolean().optional(),
    }),
  }),
  /** Weapons carrying any of these tags, e.g. "simple", "martial-finesse", "melee". */
  z.object({ weapons: z.object({ tags: z.array(z.string()).min(1) }) }),
  z.object({ abilities: z.array(Ability).min(1) }),
  /**
   * What this source's own choices whose ids start with this prefix picked,
   * e.g. "spells" for a Wizard's spellbook (decision 0010).
   */
  z.object({ picked: z.string() }),
]);
export type ChoiceFrom = z.infer<typeof ChoiceFrom>;

export const CHOICE_TYPES = [
  "skill",
  "expertise",
  "tool",
  "language",
  "feat",
  "spell",
  /** Prepare spells another choice picked, e.g. from a Wizard's spellbook. */
  "prepared-spell",
  "weapon-mastery",
  "ability",
  "option",
  "skill-or-tool",
  /** Proficiency in the skill, or Expertise if already proficient (Keen Mind). */
  "skill-or-expertise",
] as const;

export interface ChoiceGrantInput {
  type: "choice";
  id: string;
  choose: (typeof CHOICE_TYPES)[number];
  count: number;
  label: string;
  level?: number;
  from?: ChoiceFrom;
  options?: OptionInput[];
  /** May the same value be picked again at a later level (e.g. Expertise twice)? */
  replaceable?: boolean;
  /** Choices sharing a group can't pick the same option twice (e.g. invocations). */
  group?: string;
  /**
   * Spell choices: do picks start prepared? Default true. A Wizard's
   * spellbook holds more spells than the Wizard prepares.
   */
  prepared?: boolean;
}

export interface OptionInput {
  key: string;
  name: string;
  summary?: string;
  grants: GrantInput[];
  /** May be picked again in another choice of the same group. */
  repeatable?: boolean;
  /**
   * Class level needed, options (same group) that must already be picked, and
   * a saving throw the character must not already have (Resilient).
   */
  prerequisite?: { level?: number; options?: string[]; withoutSave?: string };
}

export type GrantInput = FixedGrant | ChoiceGrantInput;

export const Option: z.ZodType<OptionInput> = z.lazy(() =>
  z.object({
    key: z.string(),
    name: z.string(),
    summary: z.string().optional(),
    grants: z.array(Grant),
    repeatable: z.boolean().optional(),
    prerequisite: z
      .object({
        level: z.number().int().optional(),
        options: z.array(z.string()).optional(),
        withoutSave: z.string().optional(),
      })
      .optional(),
  }),
);

export const ChoiceGrant: z.ZodType<ChoiceGrantInput> = z.lazy(() =>
  z
    .object({
      type: z.literal("choice"),
      id: z.string().regex(/^[a-z0-9-]+$/),
      choose: z.enum(CHOICE_TYPES),
      count: z.number().int().min(1),
      label: z.string(),
      level: levelField,
      from: ChoiceFrom.optional(),
      options: z.array(Option).optional(),
      replaceable: z.boolean().optional(),
      group: z.string().optional(),
      prepared: z.boolean().optional(),
    })
    .refine((c) => (c.choose === "option") === Boolean(c.options?.length), {
      error: "option choices need options; other choices must not have them",
    })
    .refine((c) => c.choose === "option" || c.from !== undefined, {
      error: "non-option choices need a `from` filter",
    }),
);

export const Grant: z.ZodType<GrantInput> = z.lazy(() =>
  z.union([ChoiceGrant, FixedGrant]),
);
export type Grant = GrantInput;
export type ChoiceGrant = ChoiceGrantInput;
export type Option = OptionInput;

const base = {
  key: z.string().regex(/^[a-z0-9-]+$/),
  name: z.string(),
  summary: z.string(),
  source: Source,
  grants: z.array(Grant).default([]),
};

export const Species = z.object({
  ...base,
  kind: z.literal("species"),
  creatureType: z.string(),
  sizes: z.array(z.enum(["Small", "Medium"])).min(1),
  speed: z.number().int(),
});

export const Background = z.object({
  ...base,
  kind: z.literal("background"),
  /** The three abilities a player spreads +2/+1 or +1/+1/+1 over. */
  abilityOptions: z.array(Ability).length(3),
});

export const FEAT_CATEGORIES = [
  "origin",
  "general",
  "fighting-style",
  "epic-boon",
] as const;

export const Feat = z.object({
  ...base,
  kind: z.literal("feat"),
  category: z.enum(FEAT_CATEGORIES),
  prerequisite: z
    .object({
      level: z.number().int().optional(),
      /** Any one of these scores reaching its minimum qualifies. */
      abilities: z
        .array(z.object({ ability: Ability, min: z.number().int() }))
        .optional(),
      /** Any one of these feature names qualifies (e.g. Spellcasting, Pact Magic). */
      features: z.array(z.string()).optional(),
      /** Armor training needed: light, medium, heavy or shield. */
      armor: z.string().optional(),
      text: z.string().optional(),
    })
    .optional(),
  repeatable: z.boolean().default(false),
});

const twenty = z.array(z.number().int().min(0)).length(20);

/** A class's casting, or a subclass that adds it (Eldritch Knight, Arcane Trickster). */
const Spellcasting = z.object({
  ability: Ability,
  list: z.string(),
  /** Decides the slot table: full, half, third (Eldritch Knight) or pact. */
  progression: z.enum(["full", "half", "third", "pact"]),
  cantripsKnown: twenty.optional(),
  preparedSpells: twenty,
});

export const Class = z.object({
  ...base,
  kind: z.literal("class"),
  /** Class table columns other than features (Rages, Sneak Attack…), one value per level. */
  columns: z.record(z.string(), z.array(z.string()).length(20)).default({}),
  hitDie: z.number().int(),
  primaryAbilities: z.array(Ability).min(1),
  subclassLevel: z.number().int(),
  spellcasting: Spellcasting.optional(),
});

export const Subclass = z.object({
  ...base,
  kind: z.literal("subclass"),
  class: z.string(),
  spellcasting: Spellcasting.optional(),
});

export const Spell = z.object({
  key: base.key,
  name: z.string(),
  summary: z.string(),
  source: Source,
  kind: z.literal("spell"),
  level: z.number().int().min(0).max(9),
  school: z.string(),
  classes: z.array(z.string()).min(1),
  ritual: z.boolean().default(false),
  concentration: z.boolean().default(false),
  castingTime: z.string(),
  range: z.string(),
  components: z.array(z.enum(["V", "S", "M"])),
  duration: z.string(),
  /** For damage spells: the base dice ("1d10"), its type, and how it attacks. */
  damage: z
    .object({
      dice: z.string().regex(/^\d+d\d+$/),
      type: z.string(),
      delivery: z.union([z.enum(["melee", "ranged"]), z.object({ save: Ability })]),
    })
    .optional(),
});

export const Lookup = z.object({
  key: base.key,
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

/** Rules every character follows whatever their origin, e.g. starting languages. */
export const Rules = z.object({ ...base, kind: z.literal("rules") });

export const Content = z.discriminatedUnion("kind", [
  Rules,
  Species,
  Background,
  Feat,
  Class,
  Subclass,
  Spell,
  Lookup.extend({ kind: z.literal("tool") }),
  Lookup.extend({ kind: z.literal("language") }),
  Lookup.extend({ kind: z.literal("weapon") }),
  Lookup.extend({ kind: z.literal("skill") }),
]);
export type Content = z.infer<typeof Content>;
/** Content as authored in files, before defaults are filled in. */
export type ContentInput = z.input<typeof Content>;
export type ContentKind = Content["kind"];
export type SpeciesContent = z.infer<typeof Species>;
export type BackgroundContent = z.infer<typeof Background>;
export type FeatContent = z.infer<typeof Feat>;
export type ClassContent = z.infer<typeof Class>;
export type SubclassContent = z.infer<typeof Subclass>;
export type SpellContent = z.infer<typeof Spell>;
export type LookupContent = z.infer<typeof Lookup>;
