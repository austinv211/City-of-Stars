import type { BuiltCharacter, RulesetIndex } from "@/lib/ruleset/engine";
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

const lowerSet = (values: readonly string[]) =>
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

function planFeatures(
  built: BuiltCharacter,
  holdings: CharacterHoldings,
  ruleset: RulesetIndex,
): FeatureRow[] {
  const rows: FeatureRow[] = [
    ...built.feats.map((f) => ({
      name: f.name,
      description: ruleset.get("feat", f.key)?.summary ?? null,
      source: "feat",
      level_gained: 1,
    })),
    ...built.features.map((f) => ({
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
    rows.push({
      name: spell.name,
      level: spell.level,
      school: capitalize(spell.school),
      is_prepared: prepared.has(key) || spell.level === 0,
      is_ritual: spell.ritual,
      concentration: spell.concentration,
      casting_time: spell.castingTime,
      range_text: spell.range,
      components: spell.components,
      description: spell.summary,
      damage_dice: spell.damage?.dice ?? null,
      damage_type: spell.damage?.type ?? null,
      attack_type: attackTypeOf(spell.damage?.delivery),
    });
  }
  return rows;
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

/** The holdings once `plan` is applied: what the sheet would have afterwards. */
function withPlan(holdings: CharacterHoldings, plan: SyncPlan): CharacterHoldings {
  const expert = new Set(plan.newExpertise);
  return {
    ...holdings,
    skills: [
      ...holdings.skills.map((s) =>
        expert.has(s.skill) ? { ...s, is_expertise: true } : s,
      ),
      ...plan.newSkills.map((s) => ({ skill: s.skill, is_expertise: s.expertise })),
    ],
    saves: plan.lists.saving_throw_proficiencies ?? holdings.saves,
    tools: plan.lists.tool_proficiencies ?? holdings.tools,
    armor: plan.lists.armor_proficiencies ?? holdings.armor,
    weapons: plan.lists.weapon_proficiencies ?? holdings.weapons,
    languages: plan.lists.languages_known ?? holdings.languages,
    resistances: plan.lists.damage_resistances ?? holdings.resistances,
    features: [...holdings.features, ...plan.features.map((f) => f.name)],
    spells: [...holdings.spells, ...plan.spells.map((s) => s.name)],
    preparedSpells: [
      ...holdings.preparedSpells,
      ...plan.spells.filter((s) => s.is_prepared).map((s) => s.name),
      ...plan.prepare,
    ],
    resources: [...holdings.resources, ...plan.resources],
    darkvision: plan.stats.darkvision ?? holdings.darkvision,
    speed: plan.stats.speed ?? holdings.speed,
    climb: plan.stats.climb_speed ?? holdings.climb,
    swim: plan.stats.swim_speed ?? holdings.swim,
    fly: plan.stats.fly_speed ?? holdings.fly,
  };
}

/**
 * What a level-up adds: the new build's grants, minus anything the old build
 * already gave. Gaps from earlier levels are left for the sheet's prompt,
 * where the player sees and accepts them (decision 0006).
 */
export function planLevelSync(
  before: BuiltCharacter,
  after: BuiltCharacter,
  ruleset: RulesetIndex,
  holdings: CharacterHoldings,
): SyncPlan {
  const assumed = withPlan(holdings, planSync(before, ruleset, holdings));
  const plan = planSync(after, ruleset, assumed);
  const wasPrepared = preparedKeys(before);
  const held = lowerSet(assumed.spells);
  const prepare = [...preparedKeys(after)]
    .filter((key) => !wasPrepared.has(key))
    .map((key) => ruleset.get("spell", key)?.name)
    .filter(
      (name): name is string => name !== undefined && held.has(name.toLowerCase()),
    );
  return { ...plan, prepare };
}

/** Spells the build prepares: any grant or pick of them that says so. */
function preparedKeys(built: BuiltCharacter): Set<string> {
  return new Set(built.spells.filter((s) => s.alwaysPrepared).map((s) => s.key));
}
