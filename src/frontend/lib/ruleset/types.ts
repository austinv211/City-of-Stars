import type {
  Ability,
  ChoiceGrant,
  Content,
  ContentKind,
  EFFECT_KINDS,
} from "./schema";

/** The content index and the engine's inputs and outputs (decision 0003). */

// ── Index ───────────────────────────────────────────────────────────────────

export interface RulesetIndex {
  get<K extends ContentKind>(
    kind: K,
    key: string,
  ): Extract<Content, { kind: K }> | undefined;
  all<K extends ContentKind>(kind: K): Extract<Content, { kind: K }>[];
}

export function indexContent(items: readonly Content[]): RulesetIndex {
  const byKind = new Map<string, Map<string, Content>>();
  for (const item of items) {
    const bucket = byKind.get(item.kind) ?? new Map<string, Content>();
    bucket.set(item.key, item);
    byKind.set(item.kind, bucket);
  }
  return {
    get: (kind, key) => byKind.get(kind)?.get(key) as never,
    all: (kind) => [...(byKind.get(kind)?.values() ?? [])] as never,
  };
}

// ── Inputs and outputs ──────────────────────────────────────────────────────

export interface Selection {
  species: string;
  background: string;
  class: string;
  subclass: string | null;
  level: number;
  /** +2/+1 or +1/+1/+1 over the background's three abilities. */
  backgroundAbilities: Partial<Record<Ability, number>>;
  /**
   * Ability scores before bonuses. Needed to check feat prerequisites such as
   * "Strength 13+"; when absent those checks pass.
   */
  baseScores?: Partial<Record<Ability, number>>;
}

/** Choice path → picked values. Paths look like `species:elf/lineage`. */
export type Decisions = Record<string, string[]>;

export interface ChoiceOption {
  value: string;
  label: string;
  /** A short line on what picking it gives, when the content has one. */
  hint?: string;
  /** For spell options: what the spell picker shows (decision 0010). */
  spell?: SpellFacts;
}

export interface SpellFacts {
  level: number;
  school: string;
  castingTime: string;
  range: string;
  concentration: boolean;
  ritual: boolean;
  /** "1d10 fire", for damage spells. */
  damage?: string;
  /** Markdown. */
  summary: string;
}

export interface PendingChoice {
  path: string;
  label: string;
  source: string;
  /** The feature row it belongs to, when the label doesn't name it (decision 0015). */
  feature?: string;
  choose: ChoiceGrant["choose"];
  count: number;
  remaining: number;
  options: ChoiceOption[];
}

/** Every choice the build reached, made or not, so a picker can show and change it. */
export interface ChoiceState extends PendingChoice {
  /** Legal values picked so far, in order. */
  picked: string[];
  /** The offered options plus the picked ones, so the picker can show both. */
  options: ChoiceOption[];
}

export interface Granted {
  sources: string[];
  /** The sources that are direct picks in a choice (the rest are fixed grants). */
  pickedBy: string[];
}

export interface SkillGrant extends Granted {
  expertise: boolean;
  /** Choice paths that made this skill expert. */
  expertiseVia: string[];
}

/** An `effect` grant, resolved for this character (decision 0019). */
export interface BuiltEffect {
  kind: (typeof EFFECT_KINDS)[number];
  source: string;
  /** The grant's path; casting-ability effects cover spells under `scope`. */
  scope: string;
  /** Proficiency Bonus already resolved for `per: "pb"`. */
  amount?: number;
  /** `abilityFrom` already resolved to the sibling choice's pick. */
  ability?: Ability;
  skills?: string[];
  min?: number;
  weapons?: string[];
  when?: "armored";
  armor?: string;
  /** `spellsFrom` already resolved to the sibling choice's picks. */
  spells?: string[];
  classCantrips?: string;
  damageType?: string;
  mode?: string;
  die?: string;
  dieFree?: string;
}

export interface BuiltCharacter {
  abilityBonuses: Partial<Record<Ability, number>>;
  skills: Record<string, SkillGrant | undefined>;
  saves: Record<string, Granted>;
  tools: Record<string, Granted>;
  armor: Record<string, Granted>;
  weapons: Record<string, Granted>;
  languages: Record<string, Granted>;
  resistances: Record<string, Granted>;
  /** `via` is the choice path that picked it, or the parent path of a fixed grant. */
  feats: { key: string; name: string; source: string; via: string; picked: boolean }[];
  /**
   * `pickedBy` is the choice path for picked spells; fixed grants have none.
   * `via` is the path of the grant list the spell came from.
   */
  spells: {
    key: string;
    source: string;
    alwaysPrepared: boolean;
    pickedBy?: string;
    via: string;
  }[];
  effects: BuiltEffect[];
  /** Small or Medium, once known. */
  size: string | null;
  features: { name: string; summary: string | null; source: string; level: number }[];
  equipment: { value: string; amount: number; source: string }[];
  resources: { name: string; max: number; source: string }[];
  weaponMasteries: Record<string, string>;
  /** Named options picked in grouped choices, e.g. invocations. */
  optionPicks: { group: string; key: string; path: string }[];
  senses: Record<string, number>;
  /** Walking speed in feet, bonuses included. */
  speed: number;
  /** Climb, swim and fly speeds. */
  speeds: Record<string, number>;
  /** The class Hit Die size (8 for d8). */
  hitDie: number;
  /** Extra Hit Point maximum per character level (Dwarven Toughness, Tough). */
  hpPerLevel: number;
  /** Flat Hit Point maximum increase. */
  hpBonus: number;
  /** Every choice reached, in walk order. */
  choices: ChoiceState[];
  /** The choices with picks still to make. */
  pending: PendingChoice[];
  errors: string[];
}

export function emptyCharacter(): BuiltCharacter {
  return {
    abilityBonuses: {},
    skills: {},
    saves: {},
    tools: {},
    armor: {},
    weapons: {},
    languages: {},
    resistances: {},
    feats: [],
    spells: [],
    effects: [],
    size: null,
    features: [],
    equipment: [],
    resources: [],
    weaponMasteries: {},
    optionPicks: [],
    senses: {},
    speed: 0,
    speeds: {},
    hitDie: 0,
    hpPerLevel: 0,
    hpBonus: 0,
    choices: [],
    pending: [],
    errors: [],
  };
}
