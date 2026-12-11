import type { BuiltCharacter, RulesetIndex } from "@/lib/ruleset/engine";

/**
 * Lower-cased names of the spells a rule keeps prepared for the character
 * (a feat's spell, lineage spells, Hunter's Mark), as opposed to the ones the
 * player prepares from their class. Under the 2024 rules those don't count
 * toward the class's Prepared Spells limit. Cantrips never do, so they're left out.
 */
export function preparedOutsideLimit(
  ruleset: RulesetIndex,
  built: BuiltCharacter,
): Set<string> {
  const names = built.spells
    .filter((s) => s.alwaysPrepared && !s.pickedBy?.startsWith("class:"))
    .map((s) => ruleset.get("spell", s.key))
    .flatMap((spell) => (spell && spell.level > 0 ? [spell.name.toLowerCase()] : []));
  return new Set(names);
}
