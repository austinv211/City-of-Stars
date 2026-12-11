import type { BuiltCharacter, RulesetIndex } from "@/lib/ruleset/engine";
import type { SpellContent } from "@/lib/ruleset/schema";
import { armorLabel, capitalize, nameOf, weaponLabel } from "./grantLabels";

/**
 * Turns a build into additions to the character's existing columns and child
 * tables (decision 0009). Additive only: anything the player has, from the
 * build or typed by hand, stays. The creator, level-up and the sheet's
 * "Apply missing grants" (decision 0006) all go through here.
 */

/** What the character already has, as stored (display names, any case). */
export interface CharacterHoldings {
  skills: { skill: string; is_expertise: boolean }[];
  saves: string[];
  tools: string[];
  armor: string[];
  weapons: string[];
  languages: string[];
  resistances: string[];
  features: string[];
  spells: string[];
  /** Of `spells`, the ones marked prepared. */
  preparedSpells: string[];
  resources: { name: string; max: number }[];
  darkvision: number | null;
  speed: number;
  climb: number | null;
  swim: number | null;
  fly: number | null;
}

export const EMPTY_HOLDINGS: CharacterHoldings = {
  skills: [],
  saves: [],
  tools: [],
  armor: [],
  weapons: [],
  languages: [],
  resistances: [],
  features: [],
  spells: [],
  preparedSpells: [],
  resources: [],
  darkvision: null,
  speed: 0,
  climb: null,
  swim: null,
  fly: null,
};

export type ListColumn =
  | "saving_throw_proficiencies"
  | "tool_proficiencies"
  | "armor_proficiencies"
  | "weapon_proficiencies"
  | "languages_known"
  | "damage_resistances";

export type StatColumn =
  "darkvision" | "speed" | "climb_speed" | "swim_speed" | "fly_speed";

export interface FeatureRow {
  name: string;
  description: string | null;
  source: string;
  level_gained: number;
}

export interface SpellRow {
  name: string;
  level: number;
  school: string;
  is_prepared: boolean;
  is_ritual: boolean;
  concentration: boolean;
  casting_time: string;
  range_text: string;
  components: string[];
  description: string;
  damage_dice: string | null;
  damage_type: string | null;
  attack_type: string | null;
}

export interface SyncPlan {
  newSkills: { skill: string; expertise: boolean; source: string }[];
  /** Skills the character has that become Expertise. */
  newExpertise: string[];
  /** The full new value of each list column that gains something. */
  lists: Partial<Record<ListColumn, string[]>>;
  features: FeatureRow[];
  spells: SpellRow[];
  /**
   * Held spells a level-up prepares (decision 0010). Only level-ups set it,
   * so "Apply missing grants" never undoes the player's own toggles.
   */
  prepare: string[];
  resources: { name: string; max: number }[];
  /** Held resources whose maximum grew (Rage 2 → 3); current rises by `gain`. */
  raisedResources: { name: string; max: number; gain: number }[];
  stats: Partial<Record<StatColumn, number>>;
}

// ── Labels ──────────────────────────────────────────────────────────────────

/** The engine's sources read "Class: Rogue"; character_features wants the kind. */
function originOf(source: string): string {
  const kind = source.split(":")[0].trim().toLowerCase();
  return ["class", "subclass", "feat", "species", "background"].includes(kind)
    ? kind
    : "class";
}

// ── Plan ────────────────────────────────────────────────────────────────────

export const lowerSet = (values: readonly string[]) =>
  new Set(values.map((v) => v.toLowerCase()));

/** Existing values plus the missing labels, or undefined when nothing is missing. */
function extend(
  existing: readonly string[],
  labels: readonly string[],
): string[] | undefined {
  const have = lowerSet(existing);
  const missing = [...new Set(labels)].filter((l) => !have.has(l.toLowerCase()));
  return missing.length ? [...existing, ...missing] : undefined;
}

function planSkills(
  built: BuiltCharacter,
  ruleset: RulesetIndex,
  holdings: CharacterHoldings,
) {
  const held = new Map(holdings.skills.map((s) => [s.skill.toLowerCase(), s]));
  const newSkills: SyncPlan["newSkills"] = [];
  const newExpertise: string[] = [];
  for (const [key, grant] of Object.entries(built.skills)) {
    if (!grant) continue;
    const skill = nameOf(ruleset, "skill", key);
    const existing = held.get(skill.toLowerCase());
    if (!existing)
      newSkills.push({
        skill,
        expertise: grant.expertise,
        source: originOf(grant.sources[0] ?? ""),
      });
    else if (grant.expertise && !existing.is_expertise)
      newExpertise.push(existing.skill);
  }
  return { newSkills, newExpertise };
}

function planLists(
  built: BuiltCharacter,
  ruleset: RulesetIndex,
  holdings: CharacterHoldings,
) {
  const lists: SyncPlan["lists"] = {};
  const set = (column: ListColumn, existing: string[], labels: string[]) => {
    const next = extend(existing, labels);
    if (next) lists[column] = next;
  };
  set("saving_throw_proficiencies", holdings.saves, Object.keys(built.saves));
  set(
    "tool_proficiencies",
    holdings.tools,
    Object.keys(built.tools).map((k) => nameOf(ruleset, "tool", k)),
  );
  set("armor_proficiencies", holdings.armor, Object.keys(built.armor).map(armorLabel));
  set(
    "weapon_proficiencies",
    holdings.weapons,
    Object.keys(built.weapons).map((k) => weaponLabel(ruleset, k)),
  );
  set(
    "languages_known",
    holdings.languages,
    Object.keys(built.languages).map((k) => nameOf(ruleset, "language", k)),
  );
  set("damage_resistances", holdings.resistances, Object.keys(built.resistances));
  return lists;
}

/**
 * A feat whose own feature shares its name (Magic Initiate (Wizard) and its
 * "Magic Initiate" rule) reads as one feature: the feat's summary, then the rule.
 */
function featRow(
  feat: BuiltCharacter["feats"][number],
  ruleset: RulesetIndex,
  own: BuiltCharacter["features"],
): FeatureRow {
  const lines = [
    ruleset.get("feat", feat.key)?.summary,
    ...own.map((f) => f.summary),
  ].filter((line): line is string => !!line);
  return {
    name: feat.name,
    description: lines.length ? lines.join("\n\n") : null,
    source: "feat",
    level_gained: 1,
  };
}

function planFeatures(
  built: BuiltCharacter,
  holdings: CharacterHoldings,
  ruleset: RulesetIndex,
): FeatureRow[] {
  const folded = new Set<BuiltCharacter["features"][number]>();
  const ownFeatures = (feat: BuiltCharacter["feats"][number]) => {
    const own = built.features.filter(
      (f) =>
        f.source === feat.source &&
        feat.name.toLowerCase().startsWith(f.name.toLowerCase()),
    );
    own.forEach((f) => folded.add(f));
    return own;
  };
  const rows: FeatureRow[] = [
    ...built.feats.map((f) => featRow(f, ruleset, ownFeatures(f))),
    ...built.features
      .filter((f) => !folded.has(f))
      .map((f) => ({
        name: f.name,
        description: f.summary,
        source: originOf(f.source),
        level_gained: f.level,
      })),
  ];
  const have = lowerSet(holdings.features);
  return rows.filter((r) => {
    const key = r.name.toLowerCase();
    if (have.has(key)) return false;
    have.add(key);
    return true;
  });
}

function attackTypeOf(
  delivery: "melee" | "ranged" | { save: string } | undefined,
): string | null {
  if (!delivery) return null;
  return typeof delivery === "string" ? delivery : `${delivery.save} save`;
}

function planSpells(
  built: BuiltCharacter,
  holdings: CharacterHoldings,
  ruleset: RulesetIndex,
): SpellRow[] {
  const have = lowerSet(holdings.spells);
  const prepared = preparedKeys(built);
  const rows: SpellRow[] = [];
  for (const { key } of built.spells) {
    const spell = ruleset.get("spell", key);
    if (!spell || have.has(spell.name.toLowerCase())) continue;
    have.add(spell.name.toLowerCase());
    rows.push(spellRow(spell, prepared.has(key) || spell.level === 0));
  }
  return rows;
}

/** A 2024 spell as a character_spells row. */
export function spellRow(spell: SpellContent, isPrepared: boolean): SpellRow {
  return {
    name: spell.name,
    level: spell.level,
    school: capitalize(spell.school),
    is_prepared: isPrepared,
    is_ritual: spell.ritual,
    concentration: spell.concentration,
    casting_time: spell.castingTime,
    range_text: spell.range,
    components: spell.components,
    description: spell.summary,
    damage_dice: spell.damage?.dice ?? null,
    damage_type: spell.damage?.type ?? null,
    attack_type: attackTypeOf(spell.damage?.delivery),
  };
}

/** Senses and speeds only ever rise: a higher value already there wins. */
function planStats(
  built: BuiltCharacter,
  holdings: CharacterHoldings,
): SyncPlan["stats"] {
  const stats: SyncPlan["stats"] = {};
  const raise = (
    column: StatColumn,
    current: number | null,
    next: number | undefined,
  ) => {
    if (next && next > (current ?? 0)) stats[column] = next;
  };
  raise("darkvision", holdings.darkvision, built.senses.darkvision);
  raise("speed", holdings.speed, built.speed);
  raise("climb_speed", holdings.climb, built.speeds.climb);
  raise("swim_speed", holdings.swim, built.speeds.swim);
  raise("fly_speed", holdings.fly, built.speeds.fly);
  return stats;
}

export function planSync(
  built: BuiltCharacter,
  ruleset: RulesetIndex,
  holdings: CharacterHoldings,
): SyncPlan {
  return {
    ...planSkills(built, ruleset, holdings),
    lists: planLists(built, ruleset, holdings),
    features: planFeatures(built, holdings, ruleset),
    spells: planSpells(built, holdings, ruleset),
    prepare: [],
    ...planResources(built, holdings),
    stats: planStats(built, holdings),
  };
}

/** New resources, and held ones whose maximum grew. A higher hand-set max stays. */
function planResources(built: BuiltCharacter, holdings: CharacterHoldings) {
  const held = new Map(holdings.resources.map((r) => [r.name.toLowerCase(), r]));
  const resources: SyncPlan["resources"] = [];
  const raisedResources: SyncPlan["raisedResources"] = [];
  for (const { name, max } of built.resources) {
    const have = held.get(name.toLowerCase());
    if (!have) resources.push({ name, max });
    else if (max > have.max)
      raisedResources.push({ name: have.name, max, gain: max - have.max });
  }
  return { resources, raisedResources };
}

/** Spells the build prepares: any grant or pick of them that says so. */
export function preparedKeys(built: BuiltCharacter): Set<string> {
  return new Set(built.spells.filter((s) => s.alwaysPrepared).map((s) => s.key));
}
