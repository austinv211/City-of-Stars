import type { BuiltCharacter, ChoiceState, Decisions } from "@/lib/ruleset/engine";
import { choiceHome, type ChoiceGroup } from "./choiceHome";

/**
 * Which of a build's choices the sheet shows and where (decisions 0015, 0016).
 */

/**
 * Starting equipment only means something at creation. An ability increase
 * shows when it was recorded, so moving it is exact, or when a draft pick
 * opened it. One a legacy sheet never recorded is already in its scores, so
 * asking again would apply it twice (R3).
 */
export function shownOnSheet(c: ChoiceState, before: BuiltCharacter): boolean {
  if (c.path.endsWith("/equipment")) return false;
  if (c.choose !== "ability") return true;
  const was = before.choices.find((b) => b.path === c.path);
  return !was || was.picked.length > 0;
}

/** "Class: Fighter" → "class", the kind character_features stores. */
export function originOf(source: string): string {
  return source.split(":")[0].trim().toLowerCase();
}

export interface PlacedChoices {
  /** By `${origin}|${feature name}`, lower-cased. */
  rows: Map<string, ChoiceState[]>;
  groups: Map<ChoiceGroup, ChoiceState[]>;
}

export const rowKey = (origin: string, name: string) =>
  `${origin}|${name}`.toLowerCase();

export function placeChoices(
  choices: readonly ChoiceState[],
  features: BuiltCharacter["features"],
): PlacedChoices {
  const rows = new Map<string, ChoiceState[]>();
  const groups = new Map<ChoiceGroup, ChoiceState[]>();
  const add = <K>(map: Map<K, ChoiceState[]>, key: K, c: ChoiceState) =>
    map.set(key, [...(map.get(key) ?? []), c]);
  for (const c of choices) {
    const home = choiceHome(c, features);
    if (home?.kind === "row") add(rows, rowKey(originOf(home.source), home.name), c);
    else add(groups, home?.group ?? "Starting picks", c);
  }
  return { rows, groups };
}

/** Draft picks that differ from what's stored. */
export function unsavedPicks(draft: Decisions, stored: Decisions): number {
  return Object.entries(draft).filter(
    ([path, values]) => JSON.stringify(values) !== JSON.stringify(stored[path] ?? []),
  ).length;
}
