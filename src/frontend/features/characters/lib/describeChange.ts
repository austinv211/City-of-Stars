import type { Ability } from "@/lib/ruleset/schema";
import { capitalize } from "./grantLabels";
import type { CharacterHoldings, ListColumn, StatColumn } from "./buildSync";
import type { ChangePlan } from "./changePlan";
import { describeSync, LIST_LABELS, STAT_LABELS } from "./describeSync";
import { STAT_HOLDINGS } from "./syncStats";

/** A change of picks as lines the player reads before saving (R4, decision 0017). */

const ORDER: Ability[] = [
  "strength",
  "dexterity",
  "constitution",
  "intelligence",
  "wisdom",
  "charisma",
];
const LIST_HOLDINGS: Record<ListColumn, keyof CharacterHoldings> = {
  saving_throw_proficiencies: "saves",
  tool_proficiencies: "tools",
  armor_proficiencies: "armor",
  weapon_proficiencies: "weapons",
  languages_known: "languages",
  damage_resistances: "resistances",
};

function numberLines(
  plan: ChangePlan,
  sheet: { final: Record<Ability, number>; hpMax: number },
) {
  const lines = ORDER.flatMap((a) => {
    const d = plan.abilities[a];
    if (!d) return [];
    const short = a.slice(0, 3).toUpperCase();
    return [`${short} ${String(sheet.final[a])} → ${String(sheet.final[a] + d)}`];
  });
  if (plan.hp)
    lines.push(
      `Max HP ${String(sheet.hpMax)} → ${String(Math.max(1, sheet.hpMax + plan.hp))}`,
    );
  return lines;
}

function removalLines(plan: ChangePlan, holdings: CharacterHoldings) {
  const { remove } = plan;
  const lines = [
    ...remove.skills.map((s) => `Removes Skill: ${s}`),
    ...remove.unexpert.map((s) => `Removes Expertise: ${s}`),
    ...remove.features.map((f) => `Removes Feature: ${f}`),
    ...remove.spells.map((s) => `Removes Spell: ${s}`),
    ...remove.resources.map((r) => `Removes Resource: ${r}`),
  ];
  for (const [column, kept] of Object.entries(remove.lists) as [
    ListColumn,
    string[],
  ][]) {
    const keep = new Set(kept);
    for (const v of holdings[LIST_HOLDINGS[column]] as string[])
      if (!keep.has(v)) lines.push(`Removes ${LIST_LABELS[column]}: ${capitalize(v)}`);
  }
  for (const [column, value] of Object.entries(remove.stats) as [
    StatColumn,
    number | null,
  ][]) {
    const was = holdings[STAT_HOLDINGS[column]] as number | null;
    lines.push(
      `${STAT_LABELS[column]}: ${String(was)} → ${value === null ? "none" : `${String(value)} ft`}`,
    );
  }
  return lines;
}

/** List values the additions bring that the trimmed sheet lacks. */
function listAdditions(plan: ChangePlan) {
  const lines: string[] = [];
  for (const [column, values] of Object.entries(plan.add.lists) as [
    ListColumn,
    string[],
  ][]) {
    const had = new Set(
      (plan.base[LIST_HOLDINGS[column]] as string[]).map((v) => v.toLowerCase()),
    );
    for (const v of values)
      if (!had.has(v.toLowerCase()))
        lines.push(`${LIST_LABELS[column]}: ${capitalize(v)}`);
  }
  return lines;
}

export function describeChange(
  plan: ChangePlan,
  sheet: { final: Record<Ability, number>; hpMax: number },
): string[] {
  return [
    ...numberLines(plan, sheet),
    ...removalLines(plan, plan.held),
    ...describeSync({ ...plan.add, lists: {} }, plan.base),
    ...listAdditions(plan),
  ];
}
