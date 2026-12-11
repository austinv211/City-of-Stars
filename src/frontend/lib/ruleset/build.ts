import { z } from "zod";
import { Ability } from "./schema";
import type { BuiltCharacter, Decisions, RulesetIndex } from "./types";

/**
 * What `characters.build` stores (decision 0009): the ruleset, the picks that
 * aren't choices (species, class…) and every choice made, keyed by path.
 */
export const Build = z.object({
  ruleset: z.string(),
  selection: z.object({
    species: z.string(),
    background: z.string(),
    class: z.string(),
    subclass: z.string().nullable(),
    level: z.number().int().min(1).max(20),
    backgroundAbilities: z.partialRecord(Ability, z.number().int()),
    baseScores: z.partialRecord(Ability, z.number().int()).optional(),
  }),
  decisions: z.record(z.string(), z.array(z.string())),
});
export type Build = z.infer<typeof Build>;

export const DEFAULT_RULESET = "dnd-2024";

/** A stored build, or null for a legacy character or one that doesn't parse. */
export function parseBuild(json: unknown): Build | null {
  const parsed = Build.safeParse(json);
  return parsed.success ? parsed.data : null;
}

/** The fields of a characters row a legacy selection can be read from. */
export interface LegacyCharacter {
  species: string;
  background: string;
  class: string;
  subclass: string | null;
  level: number;
  backgroundBonusPrimary: string | null;
  backgroundBonusSecondary: string | null;
  baseScores?: Partial<Record<Ability, number>>;
}

const lower = (s: string) => s.trim().toLowerCase();

function keyByName(
  ruleset: RulesetIndex,
  kind: "species" | "background" | "class" | "subclass",
  name: string | null,
): string | null {
  if (!name) return null;
  const items: readonly { key: string; name: string }[] = ruleset.all(kind);
  return (
    items.find((c) => lower(c.name) === lower(name) || c.key === lower(name))?.key ??
    null
  );
}

/**
 * A best-effort selection for a character built before the engine: names are
 * matched to content keys and the old +2/+1 background bonus is carried over.
 * Returns null when the species, background or class can't be matched, as
 * for homebrew names; those characters have nothing to resolve.
 */
export function legacyBuild(ruleset: RulesetIndex, c: LegacyCharacter): Build | null {
  const species = keyByName(ruleset, "species", c.species);
  const background = keyByName(ruleset, "background", c.background);
  const cls = keyByName(ruleset, "class", c.class);
  if (!species || !background || !cls) return null;

  const backgroundAbilities: Partial<Record<Ability, number>> = {};
  const primary = Ability.safeParse(c.backgroundBonusPrimary);
  const secondary = Ability.safeParse(c.backgroundBonusSecondary);
  if (primary.success) backgroundAbilities[primary.data] = 2;
  if (secondary.success && secondary.data !== primary.data)
    backgroundAbilities[secondary.data] = 1;

  return {
    ruleset: DEFAULT_RULESET,
    selection: {
      species,
      background,
      class: cls,
      subclass: keyByName(ruleset, "subclass", c.subclass),
      level: c.level,
      backgroundAbilities,
      baseScores: c.baseScores,
    },
    decisions: {},
  };
}

/** Set one choice's picks; an empty list removes the decision. */
export function withDecision(
  decisions: Decisions,
  path: string,
  values: string[],
): Decisions {
  const rest = Object.fromEntries(
    Object.entries(decisions).filter(([p]) => p !== path),
  );
  return values.length ? { ...rest, [path]: values } : rest;
}

/**
 * The decisions worth storing: the legal picks of every choice the build
 * reached. Drops stale picks left behind by a changed species or feat.
 */
export function decisionsOf(built: BuiltCharacter): Decisions {
  return Object.fromEntries(
    built.choices.filter((c) => c.picked.length > 0).map((c) => [c.path, c.picked]),
  );
}
