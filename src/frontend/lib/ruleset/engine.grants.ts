import type { Ability, ChoiceGrant, FixedGrant } from "./schema";
import type { BuiltCharacter, BuiltEffect, Decisions, Granted } from "./types";

/** Pure pieces of the rules engine's grant handling (decision 0019). */

export function proficiencyBonus(level: number): number {
  return 2 + Math.floor((level - 1) / 4);
}

/** A grant's amount, with `per` applied for this character level. */
export function scaled(g: FixedGrant, level: number): number | undefined {
  if (g.per === "pb") return proficiencyBonus(level);
  if (g.per === "level") return (g.amount ?? 1) * level;
  return g.amount;
}

/**
 * An effect grant for this character: the Proficiency Bonus filled in, and
 * sibling-choice references (`abilityFrom`, `spellsFrom`) swapped for their
 * picks. `path` is the grant list's path; its choices sit at `path/<id>`.
 */
export function resolveEffect(
  g: FixedGrant,
  source: string,
  path: string,
  decisions: Decisions,
  level: number,
): BuiltEffect {
  const sibling = (id: string) => decisions[`${path}/${id}`] ?? [];
  const ability = g.abilityFrom ? sibling(g.abilityFrom)[0] : g.ability;
  const fields = {
    skills: g.skills,
    min: g.min,
    weapons: g.weapons,
    when: g.when,
    armor: g.armor,
    classCantrips: g.classCantrips,
    damageType: g.damageType,
    mode: g.mode,
    die: g.die,
    dieFree: g.dieFree,
    amount: scaled(g, level),
    ability: ability as Ability | undefined,
    spells: g.spellsFrom ? sibling(g.spellsFrom) : g.spells,
  };
  return {
    kind: g.value as BuiltEffect["kind"],
    source,
    scope: g.scope === "owner" ? path.slice(0, path.lastIndexOf("/")) : path,
    ...Object.fromEntries(Object.entries(fields).filter(([, v]) => v !== undefined)),
  };
}

/**
 * The background's ability increases, or null when they aren't +2/+1 or
 * +1/+1/+1 among the background's three abilities.
 */
export function backgroundIncreases(
  picked: Partial<Record<Ability, number>>,
  allowed: readonly Ability[],
): [Ability, number][] | null {
  const entries = (Object.entries(picked) as [Ability, number][]).filter(
    ([, v]) => v !== 0,
  );
  const shape = entries
    .map(([, v]) => v)
    .sort()
    .join(",");
  const inside = entries.every(([a]) => allowed.includes(a));
  return inside && (shape === "1,2" || shape === "1,1,1") ? entries : null;
}

/** Choices derive from the grants, so stable grants mean a settled build;
 *  skipping the option lists keeps this cheap for big spell lists. */
export function fingerprint(built: BuiltCharacter): string {
  const { choices: _choices, pending: _pending, ...grants } = built;
  return JSON.stringify(grants);
}

/** A spell on the character; `via` is the path of the grant list it came from. */
export function spellGrant(
  key: string,
  source: string,
  via: string,
  prepared?: boolean,
  pickedBy?: string,
): BuiltCharacter["spells"][number] {
  return { key, source, alwaysPrepared: prepared ?? true, pickedBy, via };
}

/** A sense grant: the best range wins, and `mode: "bonus"` waits to stack on it. */
export function addSense(
  senses: Record<string, number>,
  bonuses: Record<string, number>,
  g: FixedGrant,
) {
  const amount = g.amount ?? 0;
  if (g.mode === "bonus") bonuses[g.value] = (bonuses[g.value] ?? 0) + amount;
  else senses[g.value] = Math.max(senses[g.value] ?? 0, amount);
}

/** "+60 ft if you already have it" (Owl): bonuses go on top of the best range. */
export function applySenseBonuses(
  senses: Record<string, number>,
  bonuses: Record<string, number>,
) {
  for (const [sense, bonus] of Object.entries(bonuses))
    senses[sense] = (senses[sense] ?? 0) + bonus;
}

/** The "Size" choice for a species that comes in more than one size. */
export function sizeChoice(sizes: readonly string[]): ChoiceGrant {
  return {
    type: "choice",
    id: "size",
    choose: "option",
    count: 1,
    label: "Size",
    options: sizes.map((size) => ({
      key: size.toLowerCase(),
      name: size,
      summary: `Your size is ${size}.`,
      grants: [{ type: "size", value: size }],
    })),
  };
}

/** Fixed grant types that just add to a list on the character. */
export const LIST_FIELDS = {
  save: "saves",
  tool: "tools",
  armor: "armor",
  weapon: "weapons",
  language: "languages",
  resistance: "resistances",
} as const;
export type ListField = (typeof LIST_FIELDS)[keyof typeof LIST_FIELDS];

export function addTo(
  record: Record<string, Granted>,
  key: string,
  source: string,
  picked = false,
) {
  const granted = (record[key] ??= { sources: [], pickedBy: [] });
  granted.sources.push(source);
  if (picked) granted.pickedBy.push(source);
}
