import { supabase } from "@/lib/supabase";
import type { BuiltCharacter, RulesetIndex } from "@/lib/ruleset/engine";
import type { ContentKind } from "@/lib/ruleset/schema";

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
  resources: string[];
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
  resources: [],
  darkvision: null,
  speed: 0,
  climb: null,
  swim: null,
  fly: null,
};

type ListColumn =
  | "saving_throw_proficiencies"
  | "tool_proficiencies"
  | "armor_proficiencies"
  | "weapon_proficiencies"
  | "languages_known"
  | "damage_resistances";

type StatColumn = "darkvision" | "speed" | "climb_speed" | "swim_speed" | "fly_speed";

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
  resources: { name: string; max: number }[];
  stats: Partial<Record<StatColumn, number>>;
}

// ── Labels ──────────────────────────────────────────────────────────────────

const ARMOR_LABELS: Record<string, string> = {
  light: "Light Armor",
  medium: "Medium Armor",
  heavy: "Heavy Armor",
  shield: "Shields",
};
const WEAPON_CATEGORY_LABELS: Record<string, string> = {
  simple: "Simple Weapons",
  martial: "Martial Weapons",
};

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function nameOf(ruleset: RulesetIndex, kind: ContentKind, key: string): string {
  return ruleset.get(kind, key)?.name ?? key;
}

/** The engine's sources read "Class: Rogue"; character_features wants the kind. */
function originOf(source: string): string {
  const kind = source.split(":")[0].trim().toLowerCase();
  return ["class", "subclass", "feat", "species", "background"].includes(kind) ? kind : "class";
}

// ── Plan ────────────────────────────────────────────────────────────────────

const lowerSet = (values: readonly string[]) => new Set(values.map((v) => v.toLowerCase()));

/** Existing values plus the missing labels, or undefined when nothing is missing. */
function extend(existing: readonly string[], labels: readonly string[]): string[] | undefined {
  const have = lowerSet(existing);
  const missing = [...new Set(labels)].filter((l) => !have.has(l.toLowerCase()));
  return missing.length ? [...existing, ...missing] : undefined;
}

function planSkills(built: BuiltCharacter, ruleset: RulesetIndex, holdings: CharacterHoldings) {
  const held = new Map(holdings.skills.map((s) => [s.skill.toLowerCase(), s]));
  const newSkills: SyncPlan["newSkills"] = [];
  const newExpertise: string[] = [];
  for (const [key, grant] of Object.entries(built.skills)) {
    if (!grant) continue;
    const skill = nameOf(ruleset, "skill", key);
    const existing = held.get(skill.toLowerCase());
    if (!existing) newSkills.push({ skill, expertise: grant.expertise, source: originOf(grant.sources[0] ?? "") });
    else if (grant.expertise && !existing.is_expertise) newExpertise.push(existing.skill);
  }
  return { newSkills, newExpertise };
}

function planLists(built: BuiltCharacter, ruleset: RulesetIndex, holdings: CharacterHoldings) {
  const lists: SyncPlan["lists"] = {};
  const set = (column: ListColumn, existing: string[], labels: string[]) => {
    const next = extend(existing, labels);
    if (next) lists[column] = next;
  };
  set("saving_throw_proficiencies", holdings.saves, Object.keys(built.saves));
  set("tool_proficiencies", holdings.tools, Object.keys(built.tools).map((k) => nameOf(ruleset, "tool", k)));
  set("armor_proficiencies", holdings.armor, Object.keys(built.armor).map((k) => ARMOR_LABELS[k] ?? capitalize(k)));
  set(
    "weapon_proficiencies",
    holdings.weapons,
    Object.keys(built.weapons).map((k) => WEAPON_CATEGORY_LABELS[k] ?? nameOf(ruleset, "weapon", k)),
  );
  set("languages_known", holdings.languages, Object.keys(built.languages).map((k) => nameOf(ruleset, "language", k)));
  set("damage_resistances", holdings.resistances, Object.keys(built.resistances));
  return lists;
}

function planFeatures(built: BuiltCharacter, holdings: CharacterHoldings, ruleset: RulesetIndex): FeatureRow[] {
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

function attackTypeOf(delivery: "melee" | "ranged" | { save: string } | undefined): string | null {
  if (!delivery) return null;
  return typeof delivery === "string" ? delivery : `${delivery.save} save`;
}

function planSpells(built: BuiltCharacter, holdings: CharacterHoldings, ruleset: RulesetIndex): SpellRow[] {
  const have = lowerSet(holdings.spells);
  const rows: SpellRow[] = [];
  for (const { key, alwaysPrepared } of built.spells) {
    const spell = ruleset.get("spell", key);
    if (!spell || have.has(spell.name.toLowerCase())) continue;
    have.add(spell.name.toLowerCase());
    rows.push({
      name: spell.name,
      level: spell.level,
      school: capitalize(spell.school),
      is_prepared: alwaysPrepared || spell.level === 0,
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
function planStats(built: BuiltCharacter, holdings: CharacterHoldings): SyncPlan["stats"] {
  const stats: SyncPlan["stats"] = {};
  const raise = (column: StatColumn, current: number | null, next: number | undefined) => {
    if (next && next > (current ?? 0)) stats[column] = next;
  };
  raise("darkvision", holdings.darkvision, built.senses.darkvision);
  raise("speed", holdings.speed, built.speed);
  raise("climb_speed", holdings.climb, built.speeds.climb);
  raise("swim_speed", holdings.swim, built.speeds.swim);
  raise("fly_speed", holdings.fly, built.speeds.fly);
  return stats;
}

export function planSync(built: BuiltCharacter, ruleset: RulesetIndex, holdings: CharacterHoldings): SyncPlan {
  const haveResources = lowerSet(holdings.resources);
  return {
    ...planSkills(built, ruleset, holdings),
    lists: planLists(built, ruleset, holdings),
    features: planFeatures(built, holdings, ruleset),
    spells: planSpells(built, holdings, ruleset),
    resources: built.resources
      .filter((r) => !haveResources.has(r.name.toLowerCase()))
      .map((r) => ({ name: r.name, max: r.max })),
    stats: planStats(built, holdings),
  };
}

export function isEmptySync(plan: SyncPlan): boolean {
  return describeSync(plan).length === 0;
}

const LIST_LABELS: Record<ListColumn, string> = {
  saving_throw_proficiencies: "Saving throw",
  tool_proficiencies: "Tool",
  armor_proficiencies: "Armor",
  weapon_proficiencies: "Weapons",
  languages_known: "Language",
  damage_resistances: "Resistance",
};
const STAT_LABELS: Record<StatColumn, string> = {
  darkvision: "Darkvision",
  speed: "Speed",
  climb_speed: "Climb speed",
  swim_speed: "Swim speed",
  fly_speed: "Fly speed",
};

/** One line per addition, for the sheet's "Apply missing grants" list. */
export function describeSync(plan: SyncPlan, holdings: CharacterHoldings = EMPTY_HOLDINGS): string[] {
  const lines = [
    ...plan.newSkills.map((s) => `Skill: ${s.skill}${s.expertise ? " (Expertise)" : ""}`),
    ...plan.newExpertise.map((s) => `Expertise: ${s}`),
  ];
  const before: Record<ListColumn, string[]> = {
    saving_throw_proficiencies: holdings.saves,
    tool_proficiencies: holdings.tools,
    armor_proficiencies: holdings.armor,
    weapon_proficiencies: holdings.weapons,
    languages_known: holdings.languages,
    damage_resistances: holdings.resistances,
  };
  for (const [column, values] of Object.entries(plan.lists) as [ListColumn, string[]][]) {
    for (const v of values.slice(before[column].length)) lines.push(`${LIST_LABELS[column]}: ${capitalize(v)}`);
  }
  lines.push(
    ...plan.features.map((f) => `Feature: ${f.name}`),
    ...plan.spells.map((s) => `Spell: ${s.name}`),
    ...plan.resources.map((r) => `Resource: ${r.name}`),
    ...(Object.entries(plan.stats) as [StatColumn, number][]).map(([c, v]) => `${STAT_LABELS[c]}: ${String(v)} ft`),
  );
  return lines;
}

// ── Apply ───────────────────────────────────────────────────────────────────

/** Writes a plan. Each table is one request, so a failure leaves earlier ones applied. */
export async function applySync(characterId: string, plan: SyncPlan): Promise<void> {
  const columns = { ...plan.lists, ...plan.stats };
  if (Object.keys(columns).length) {
    const { error } = await supabase.from("characters").update(columns).eq("id", characterId);
    if (error) throw error;
  }
  const inserts = [
    plan.newSkills.length &&
      supabase.from("character_proficiencies").insert(
        plan.newSkills.map((s) => ({
          character_id: characterId,
          skill: s.skill,
          source: s.source,
          is_expertise: s.expertise,
        })),
      ),
    plan.newExpertise.length &&
      supabase
        .from("character_proficiencies")
        .update({ is_expertise: true })
        .eq("character_id", characterId)
        .in("skill", plan.newExpertise),
    plan.features.length &&
      supabase
        .from("character_features")
        .insert(plan.features.map((f) => ({ ...f, character_id: characterId }))),
    plan.spells.length &&
      supabase.from("character_spells").insert(plan.spells.map((s) => ({ ...s, character_id: characterId }))),
    plan.resources.length &&
      supabase.from("character_resources").insert(
        plan.resources.map((r) => ({ character_id: characterId, name: r.name, max: r.max, current: r.max })),
      ),
  ];
  for (const request of inserts) {
    if (!request) continue;
    const { error } = await request;
    if (error) throw error;
  }
}
