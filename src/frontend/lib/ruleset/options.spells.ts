import type { SpellContent } from "./schema";
import type { BuiltCharacter, ChoiceOption, RulesetIndex } from "./types";

/** Spell options for choices: what the spell picker shows (decision 0010). */

export function spellOption(s: SpellContent): ChoiceOption {
  const level = s.level === 0 ? "Cantrip" : `Level ${String(s.level)}`;
  return {
    value: s.key,
    label: s.name,
    hint: `${level} ${s.school}${s.ritual ? " · Ritual" : ""}`,
    spell: {
      level: s.level,
      school: s.school,
      castingTime: s.castingTime,
      range: s.range,
      concentration: s.concentration,
      ritual: s.ritual,
      damage: s.damage && `${s.damage.dice} ${s.damage.type}`,
      summary: s.summary,
    },
  };
}

/**
 * Spells the character has from grants under a path, filtered: "one of your
 * known Warlock cantrips that deals damage" (Agonizing Blast).
 */
export function knownSpellOptions(
  ruleset: RulesetIndex,
  view: BuiltCharacter,
  f: { under: string; level?: number; damage?: boolean; attackRoll?: boolean },
): ChoiceOption[] {
  const under = (via: string) =>
    via === f.under || [":", "/"].some((sep) => via.startsWith(`${f.under}${sep}`));
  const keys = new Set(view.spells.filter((s) => under(s.via)).map((s) => s.key));
  return [...keys]
    .map((k) => ruleset.get("spell", k))
    .filter((s): s is SpellContent => s !== undefined)
    .filter((s) => f.level === undefined || s.level === f.level)
    .filter((s) => !f.damage || s.damage !== undefined)
    .filter((s) => !f.attackRoll || typeof s.damage?.delivery === "string")
    .map(spellOption);
}
