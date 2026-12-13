import { spellCastingAbility } from "@/lib/ruleset/effects";
import type { BuiltCharacter } from "@/lib/ruleset/engine";
import type { Ability, SpellContent } from "@/lib/ruleset/schema";
import {
  spellDamageBonus,
  spellRangeBonus,
  type Modifiers,
  type SheetEffects,
} from "./sheetEffects";

/**
 * Per-spell numbers from effect grants (decision 0019), looked up by the
 * spell's name as the sheet stores it: the ability a lineage or feat spell is
 * cast with, and what Agonizing Blast or Eldritch Spear add.
 */
export function spellHooks(input: {
  built: BuiltCharacter | null;
  effects: SheetEffects;
  spells: readonly SpellContent[];
  final: Record<Ability, number>;
}) {
  const { built, effects } = input;
  const byName = new Map(input.spells.map((s) => [s.name.toLowerCase(), s]));
  const content = (name: string) => byName.get(name.toLowerCase());
  const mods = Object.fromEntries(
    Object.entries(input.final).map(([a, score]) => [a, Math.floor((score - 10) / 2)]),
  ) as Modifiers;
  const rangeSource = (key: string) =>
    effects.spellRange
      .filter((e) => e.spells?.includes(key))
      .map((e) => e.source.split(": ").pop() ?? e.source)
      .join(", ");

  const abilityFor = (name: string): Ability | null => {
    const spell = content(name);
    return spell && built ? spellCastingAbility(built, spell.key) : null;
  };
  return {
    abilityFor,
    /**
     * "INT · +5 · DC 13" for a spell cast with another ability than the
     * class's (a lineage or Magic Initiate spell); null when it's the same.
     */
    castingNote: (
      name: string,
      classAbility: string | null,
      proficiencyBonus: number,
    ) => {
      const ability = abilityFor(name);
      if (!ability || ability === classAbility) return null;
      const attack = mods[ability] + proficiencyBonus;
      const sign = attack >= 0 ? "+" : "";
      return `${ability.slice(0, 3).toUpperCase()} · ${sign}${String(attack)} · DC ${String(8 + attack)}`;
    },
    modFor: (name: string): number | undefined => {
      const ability = abilityFor(name);
      return ability ? mods[ability] : undefined;
    },
    damageBonus: (name: string): number => {
      const spell = content(name);
      if (!spell) return 0;
      const facts = {
        key: spell.key,
        level: spell.level,
        classes: spell.classes,
        damageType: spell.damage?.type ?? null,
      };
      return spellDamageBonus(effects, facts, mods);
    },
    notesFor: (name: string): string[] => {
      const spell = content(name);
      const feet = spell ? spellRangeBonus(effects, spell.key) : 0;
      return feet && spell
        ? [`Range +${String(feet)} ft (${rangeSource(spell.key)})`]
        : [];
    },
  };
}
