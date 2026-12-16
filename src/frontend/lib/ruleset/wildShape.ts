import type { MonsterContent } from "./schema";
import type { ChoiceOption, RulesetIndex } from "./types";

/**
 * Wild Shape (decision 0020): which Beasts a Druid can know, by the Beast
 * Shapes table, and the numbers a form brings.
 */

/** The Beast Shapes table: the CR cap and Fly Speed at each Druid level. */
export function beastShapes(druidLevel: number): { maxCr: number; fly: boolean } {
  if (druidLevel >= 8) return { maxCr: 1, fly: true };
  if (druidLevel >= 4) return { maxCr: 0.5, fly: false };
  return { maxCr: 0.25, fly: false };
}

/** A hybrid form's key: the creature whose limbs the character gains (decision 0061). */
export const HYBRID_PREFIX = "hybrid:";

/** The creature a form's key names: a hybrid's is after its prefix. */
export const creatureOf = (key: string) =>
  key.startsWith(HYBRID_PREFIX) ? key.slice(HYBRID_PREFIX.length) : key;

/**
 * A form's display name: "Owlbear", or "Giant Spider hybrid" (decision
 * 0061). `nameOf` gives a creature's name from wherever its block was read.
 */
export function formLabel(
  nameOf: (creature: string) => string | undefined,
  key: string,
): string {
  const name = nameOf(creatureOf(key));
  if (!name) return key;
  return key.startsWith(HYBRID_PREFIX) ? `${name} hybrid` : name;
}

/** "1/4" → 0.25. */
export function crValue(cr: string): number {
  const [n, d] = cr.split("/").map(Number);
  return d ? n / d : n;
}

/** A form's speeds in feet by mode, from its stat block ("40 ft., Climb 30 ft."). */
export function formSpeeds(m: MonsterContent): Partial<Record<string, number>> {
  const out: Partial<Record<string, number>> = { walk: m.walkSpeed };
  for (const [, mode, feet] of m.speed.matchAll(/(Burrow|Climb|Fly|Swim) (\d+) ft/gi))
    out[mode.toLowerCase()] = Number(feet);
  return out;
}

/** "Medium · CR 1/4 · AC 12 · HP 11 · 40 ft., Climb 30 ft." */
export function formHint(m: MonsterContent): string {
  return [
    m.size,
    `CR ${m.cr}`,
    `AC ${String(m.ac)}`,
    `HP ${String(m.hp)}`,
    m.speed,
  ].join(" · ");
}

/** The Beasts a Druid of this level can know, lowest CR first. */
export function beastFormOptions(
  ruleset: RulesetIndex,
  druidLevel: number,
): ChoiceOption[] {
  const { maxCr, fly } = beastShapes(druidLevel);
  return ruleset
    .all("monster")
    .filter(
      (m) =>
        m.type.startsWith("Beast") &&
        crValue(m.cr) <= maxCr &&
        (fly || !("fly" in formSpeeds(m))),
    )
    .sort((a, b) => crValue(a.cr) - crValue(b.cr) || a.name.localeCompare(b.name))
    .map((m) => ({ value: m.key, label: m.name, hint: formHint(m) }));
}
