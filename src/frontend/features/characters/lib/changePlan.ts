import type { BuiltCharacter, RulesetIndex } from "@/lib/ruleset/engine";
import type { Ability } from "@/lib/ruleset/schema";
import { abilityModifier } from "../types/character.types";
import {
  EMPTY_HOLDINGS,
  planSync,
  type CharacterHoldings,
  type ListColumn,
  type StatColumn,
  type SyncPlan,
} from "./buildSync";
import { LIST_LABELS } from "./describeSync";
import { planLevelSync } from "./levelSync";
import { STAT_HOLDINGS } from "./syncStats";

/**
 * Changing picks on the sheet (decision 0016): what only the old build gave
 * comes off, what the new one gives goes on, and ability scores and HP move
 * by the difference. Both builds are compared in sheet terms (each one's
 * sync against an empty sheet), so a grant another source still gives stays.
 */

export interface RemovalPlan {
  /** Skill rows to delete. */
  skills: string[];
  /** Skills that keep proficiency but lose Expertise. */
  unexpert: string[];
  /** The full new value of each list column that loses something. */
  lists: Partial<Record<ListColumn, string[]>>;
  /** Feature rows to delete; rows with source "custom" never are. */
  features: string[];
  spells: string[];
  resources: string[];
  /** Senses and speeds the old pick raised, lowered to the new build's value. */
  stats: Partial<Record<StatColumn, number | null>>;
}

export interface ChangePlan {
  add: SyncPlan;
  /** The sheet as it is now. */
  held: CharacterHoldings;
  /** The sheet once the removals are applied, which `add` works from. */
  base: CharacterHoldings;
  remove: RemovalPlan;
  /** Signed changes to the stored base scores, already capped. */
  abilities: Partial<Record<Ability, number>>;
  /** Signed change to max (and current) HP. */
  hp: number;
}

const LIST_HOLDINGS: Record<ListColumn, keyof CharacterHoldings> = {
  saving_throw_proficiencies: "saves",
  tool_proficiencies: "tools",
  armor_proficiencies: "armor",
  weapon_proficiencies: "weapons",
  languages_known: "languages",
  damage_resistances: "resistances",
};

const ABILITIES: Ability[] = [
  "strength",
  "dexterity",
  "constitution",
  "intelligence",
  "wisdom",
  "charisma",
];

const lower = (values: readonly string[]) =>
  new Set(values.map((v) => v.toLowerCase()));

/** Names `before` gives that `after` doesn't, among those the sheet holds. */
function dropped(before: string[], after: string[], held: readonly string[]): string[] {
  const kept = lower(after);
  const has = lower(held);
  return before.filter((v) => !kept.has(v.toLowerCase()) && has.has(v.toLowerCase()));
}

/** A list value's key for keeping it: "damage_resistances:acid". */
const listKey = (column: ListColumn, value: string) =>
  `${column}:${value.toLowerCase()}`;

function droppedLists(
  was: SyncPlan,
  now: SyncPlan,
  holdings: CharacterHoldings,
  keep: ReadonlySet<string>,
) {
  const lists: RemovalPlan["lists"] = {};
  for (const [column, key] of Object.entries(LIST_HOLDINGS) as [
    ListColumn,
    keyof CharacterHoldings,
  ][]) {
    const held = holdings[key] as string[];
    const gone = lower(
      dropped(was.lists[column] ?? [], now.lists[column] ?? [], held).filter(
        (v) => !keep.has(listKey(column, v)),
      ),
    );
    if (gone.size) lists[column] = held.filter((v) => !gone.has(v.toLowerCase()));
  }
  return lists;
}

function droppedStats(was: SyncPlan, now: SyncPlan, holdings: CharacterHoldings) {
  const stats: RemovalPlan["stats"] = {};
  for (const [column, key] of Object.entries(STAT_HOLDINGS) as [
    StatColumn,
    keyof CharacterHoldings,
  ][]) {
    const old = was.stats[column];
    const next = now.stats[column];
    if (old && (next ?? 0) < old && holdings[key] === old) stats[column] = next ?? null;
  }
  return stats;
}

export function planRemoval(
  before: BuiltCharacter,
  after: BuiltCharacter,
  ruleset: RulesetIndex,
  holdings: CharacterHoldings,
  /** List values to leave on the sheet (decision 0022), by `listKey`. */
  keep: ReadonlySet<string> = new Set(),
): RemovalPlan {
  const was = planSync(before, ruleset, EMPTY_HOLDINGS);
  const now = planSync(after, ruleset, EMPTY_HOLDINGS);
  const names = (rows: readonly { name: string }[]) => rows.map((r) => r.name);
  const skillNames = (p: SyncPlan) => p.newSkills.map((s) => s.skill);
  const experts = (p: SyncPlan) =>
    p.newSkills.filter((s) => s.expertise).map((s) => s.skill);
  const skills = dropped(
    skillNames(was),
    skillNames(now),
    holdings.skills.map((s) => s.skill),
  );
  const gone = lower(skills);
  return {
    skills,
    unexpert: dropped(
      experts(was),
      experts(now),
      holdings.skills.filter((s) => s.is_expertise).map((s) => s.skill),
    ).filter((s) => !gone.has(s.toLowerCase())),
    lists: droppedLists(was, now, holdings, keep),
    features: dropped(names(was.features), names(now.features), holdings.features),
    spells: dropped(names(was.spells), names(now.spells), holdings.spells),
    resources: dropped(
      names(was.resources),
      names(now.resources),
      names(holdings.resources),
    ),
    stats: droppedStats(was, now, holdings),
  };
}

/** The sheet once `remove` is applied, so the add plan works from it. */
function withoutRemoval(h: CharacterHoldings, remove: RemovalPlan): CharacterHoldings {
  const not = (gone: string[]) => {
    const set = lower(gone);
    return (v: string) => !set.has(v.toLowerCase());
  };
  const unexpert = lower(remove.unexpert);
  const next: CharacterHoldings = {
    ...h,
    skills: h.skills
      .filter((s) => not(remove.skills)(s.skill))
      .map((s) =>
        unexpert.has(s.skill.toLowerCase()) ? { ...s, is_expertise: false } : s,
      ),
    features: h.features.filter(not(remove.features)),
    spells: h.spells.filter(not(remove.spells)),
    preparedSpells: h.preparedSpells.filter(not(remove.spells)),
    resources: h.resources.filter((r) => not(remove.resources)(r.name)),
  };
  for (const [column, values] of Object.entries(remove.lists) as [
    ListColumn,
    string[],
  ][])
    Object.assign(next, { [LIST_HOLDINGS[column]]: values });
  for (const [column, value] of Object.entries(remove.stats) as [
    StatColumn,
    number | null,
  ][])
    Object.assign(next, { [STAT_HOLDINGS[column]]: value });
  return next;
}

/**
 * The add plan assumes the old build is all on the sheet, so its full list
 * values would bring back what the removal takes off.
 */
function withoutDropped(
  add: SyncPlan,
  remove: RemovalPlan,
  holdings: CharacterHoldings,
): SyncPlan {
  const lists = { ...add.lists };
  for (const [column, kept] of Object.entries(remove.lists) as [
    ListColumn,
    string[],
  ][]) {
    const keep = lower(kept);
    const gone = lower(
      (holdings[LIST_HOLDINGS[column]] as string[]).filter(
        (v) => !keep.has(v.toLowerCase()),
      ),
    );
    const values = lists[column];
    if (values) lists[column] = values.filter((v) => !gone.has(v.toLowerCase()));
  }
  return { ...add, lists };
}

/**
 * Build bonuses moved from `before` to `after`, applied to the final scores:
 * never above the cap (20, or 30 from level 19 for Epic Boons), never below 1.
 */
export function abilityChanges(
  before: BuiltCharacter,
  after: BuiltCharacter,
  final: Record<Ability, number>,
  level: number,
): Partial<Record<Ability, number>> {
  const cap = level >= 19 ? 30 : 20;
  const out: Partial<Record<Ability, number>> = {};
  for (const a of ABILITIES) {
    const raw = (after.abilityBonuses[a] ?? 0) - (before.abilityBonuses[a] ?? 0);
    const delta =
      raw > 0
        ? Math.min(raw, Math.max(0, cap - final[a]))
        : Math.max(raw, 1 - final[a]);
    if (delta !== 0) out[a] = delta;
  }
  return out;
}

/** Max HP moved by the Constitution modifier and per-level and flat HP grants. */
export function hpChange(
  before: BuiltCharacter,
  after: BuiltCharacter,
  conBefore: number,
  conAfter: number,
  level: number,
): number {
  const perLevel =
    abilityModifier(conAfter) -
    abilityModifier(conBefore) +
    after.hpPerLevel -
    before.hpPerLevel;
  return perLevel * level + after.hpBonus - before.hpBonus;
}

export function planChange(input: {
  before: BuiltCharacter;
  after: BuiltCharacter;
  ruleset: RulesetIndex;
  holdings: CharacterHoldings;
  final: Record<Ability, number>;
  level: number;
  keep?: ReadonlySet<string>;
}): ChangePlan {
  const { before, after, ruleset, holdings, final, level, keep } = input;
  const remove = planRemoval(before, after, ruleset, holdings, keep);
  const abilities = abilityChanges(before, after, final, level);
  const con = final.constitution;
  const base = withoutRemoval(holdings, remove);
  return {
    held: holdings,
    base,
    add: withoutDropped(planLevelSync(before, after, ruleset, base), remove, holdings),
    remove,
    abilities,
    hp: hpChange(before, after, con, con + (abilities.constitution ?? 0), level),
  };
}

export interface ListRemoval {
  /** What to put in `keep` to leave it on the sheet. */
  key: string;
  label: string;
  value: string;
}

/**
 * The list values a change takes off the sheet. The player may have added
 * one by hand too, so the preview offers to keep each (decision 0022).
 */
export function listRemovals(
  plan: ChangePlan,
  holdings: CharacterHoldings,
): ListRemoval[] {
  return (Object.entries(plan.remove.lists) as [ListColumn, string[]][]).flatMap(
    ([column, kept]) => {
      const stays = new Set(kept);
      return (holdings[LIST_HOLDINGS[column]] as string[])
        .filter((v) => !stays.has(v))
        .map((value) => ({
          key: listKey(column, value),
          label: LIST_LABELS[column],
          value,
        }));
    },
  );
}
