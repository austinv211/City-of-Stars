import { buildCharacter } from "@/lib/ruleset/engine";
import type {
  BuiltCharacter,
  ChoiceState,
  Decisions,
  RulesetIndex,
} from "@/lib/ruleset/engine";
import { decisionsOf, type Build } from "@/lib/ruleset/build";
import type { Ability } from "@/lib/ruleset/schema";
import { abilityModifier } from "../types/character.types";

/**
 * Levelling up with the rules engine (R3): build the character at its level
 * and at the next, and what differs is what this level brings.
 */

export interface LevelUpBuilds {
  before: BuiltCharacter;
  after: BuiltCharacter;
  /** The build to store once the level is applied. */
  next: Build;
}

/** `subclass` fills in a subclass picked at this level; `decisions` are this level's picks. */
export function levelUpBuilds(
  ruleset: RulesetIndex,
  build: Build,
  subclass: string | null,
  decisions: Decisions,
): LevelUpBuilds {
  const { selection } = build;
  const before = buildCharacter(ruleset, selection, build.decisions);
  const nextSelection = {
    ...selection,
    level: selection.level + 1,
    subclass: selection.subclass ?? subclass,
  };
  const nextDecisions = { ...build.decisions, ...decisions };
  const after = buildCharacter(ruleset, nextSelection, nextDecisions);
  return {
    before,
    after,
    // Only picks the build still reaches, so a changed feat leaves no stale sub-picks.
    next: { ...build, selection: nextSelection, decisions: decisionsOf(after) },
  };
}

/** The level being gained reaches the class's subclass level with none chosen yet. */
export function needsSubclass(ruleset: RulesetIndex, build: Build): boolean {
  const cls = ruleset.get("class", build.selection.class);
  return (
    !!cls && !build.selection.subclass && build.selection.level + 1 >= cls.subclassLevel
  );
}

/**
 * Choices this level adds. Ones left open from earlier levels (a legacy
 * character's, say) are the sheet's prompt to raise, not a reason to block.
 */
export function newChoices(
  before: BuiltCharacter,
  after: BuiltCharacter,
): ChoiceState[] {
  const had = new Set(before.choices.map((c) => c.path));
  return after.choices.filter((c) => !had.has(c.path));
}

export function newFeatures(before: BuiltCharacter, after: BuiltCharacter) {
  const had = new Set(before.features.map((f) => `${f.source}|${f.name}`));
  return after.features.filter((f) => !had.has(`${f.source}|${f.name}`));
}

const ABILITIES: Ability[] = [
  "strength",
  "dexterity",
  "constitution",
  "intelligence",
  "wisdom",
  "charisma",
];

/**
 * Score increases this level brings, capped at 20 -- or 30 for an Epic Boon,
 * the only feat a class gives from level 19.
 */
export function abilityGains(
  before: BuiltCharacter,
  after: BuiltCharacter,
  finalScores: Partial<Record<Ability, number>>,
  targetLevel: number,
): Partial<Record<Ability, number>> {
  const cap = targetLevel >= 19 ? 30 : 20;
  const gains: Partial<Record<Ability, number>> = {};
  for (const a of ABILITIES) {
    const raw = (after.abilityBonuses[a] ?? 0) - (before.abilityBonuses[a] ?? 0);
    const room = cap - (finalScores[a] ?? 10);
    const gain = Math.min(raw, Math.max(0, room));
    if (gain > 0) gains[a] = gain;
  }
  return gains;
}

export interface HpGainInput {
  hitDie: number;
  /** The die result, or null to take the average. */
  roll: number | null;
  oldLevel: number;
  conBefore: number;
  conAfter: number;
  /** Flat HP per level (Tough, Dwarven Toughness) before and after this level. */
  perLevelBefore?: number;
  perLevelAfter?: number;
}

/**
 * HP for the new level, plus what earlier levels gain retroactively: a
 * higher Constitution modifier or a new per-level bonus counts for every
 * level the character already had.
 */
export function hpGain(input: HpGainInput): number {
  const { hitDie, roll, oldLevel, conBefore, conAfter } = input;
  const perBefore = input.perLevelBefore ?? 0;
  const perAfter = input.perLevelAfter ?? 0;
  const die = roll ?? Math.floor(hitDie / 2) + 1;
  const thisLevel = Math.max(1, die + abilityModifier(conAfter)) + perAfter;
  const retro =
    (abilityModifier(conAfter) - abilityModifier(conBefore) + perAfter - perBefore) *
    oldLevel;
  return thisLevel + retro;
}
