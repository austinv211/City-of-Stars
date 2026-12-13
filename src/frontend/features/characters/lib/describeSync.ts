import { capitalize } from "./grantLabels";
import {
  EMPTY_HOLDINGS,
  type CharacterHoldings,
  type ListColumn,
  type StatColumn,
  type SyncPlan,
} from "./buildSync";

/** A sync plan as lines a player can read before applying it (decision 0006). */

export function isEmptySync(plan: SyncPlan): boolean {
  return describeSync(plan).length === 0;
}

export const LIST_LABELS: Record<ListColumn, string> = {
  saving_throw_proficiencies: "Saving throw",
  tool_proficiencies: "Tool",
  armor_proficiencies: "Armor",
  weapon_proficiencies: "Weapons",
  languages_known: "Language",
  damage_resistances: "Resistance",
};
export const STAT_LABELS: Record<StatColumn, string> = {
  darkvision: "Darkvision",
  blindsight: "Blindsight",
  tremorsense: "Tremorsense",
  truesight: "Truesight",
  speed: "Speed",
  climb_speed: "Climb speed",
  swim_speed: "Swim speed",
  fly_speed: "Fly speed",
};

/** One line per addition, for the sheet's "Apply missing grants" list. */
export function describeSync(
  plan: SyncPlan,
  holdings: CharacterHoldings = EMPTY_HOLDINGS,
): string[] {
  const lines = [
    ...plan.newSkills.map(
      (s) => `Skill: ${s.skill}${s.expertise ? " (Expertise)" : ""}`,
    ),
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
  for (const [column, values] of Object.entries(plan.lists) as [
    ListColumn,
    string[],
  ][]) {
    for (const v of values.slice(before[column].length))
      lines.push(`${LIST_LABELS[column]}: ${capitalize(v)}`);
  }
  lines.push(
    ...plan.features.map((f) => `Feature: ${f.name}`),
    ...plan.spells.map((s) => `Spell: ${s.name}`),
    ...plan.prepare.map((name) => `Prepared: ${name}`),
    ...plan.resources.map((r) => `Resource: ${r.name}`),
    ...plan.raisedResources.map(
      (r) => `${capitalize(r.name)}: ${String(r.max - r.gain)} → ${String(r.max)} uses`,
    ),
    ...(Object.entries(plan.stats) as [StatColumn, number][]).map(
      ([c, v]) => `${STAT_LABELS[c]}: ${String(v)} ft`,
    ),
    ...(plan.size ? [`Size: ${plan.size}`] : []),
  );
  return lines;
}
