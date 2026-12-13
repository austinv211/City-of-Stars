/**
 * Decision 0005: every known cantrip that makes a spell attack or forces a
 * save for damage is an attack, derived from the Spells list rather than
 * stored twice.
 */

interface SpellLike {
  name: string;
  level: number;
  damage_dice: string | null;
  damage_type: string | null;
  attack_type: string | null;
}

export interface CantripAttack {
  name: string;
  kind: "attack" | "save";
  /** Spell attack bonus, for attack cantrips. */
  bonus: number | null;
  /** Save DC and ability, for save cantrips. */
  dc: number | null;
  saveAbility: string | null;
  /** Damage dice at the character's level. */
  dice: string;
  /** Added to the damage roll by effects (Agonizing Blast, Potent Spellcasting). */
  damageMod: number;
  damageType: string | null;
  /** Range and other notes from effects (Eldritch Spear). */
  notes: string[];
}

export interface Caster {
  level: number;
  spellMod: number;
  proficiencyBonus: number;
  /** A spell cast with a different ability (a lineage's), by spell name. */
  modFor?: (name: string) => number | undefined;
  /** Damage effects add to this spell (decision 0019). */
  damageBonus?: (name: string) => number;
  notesFor?: (name: string) => string[];
}

/** Cantrip damage grows by one die at character levels 5, 11 and 17. */
export function cantripDiceCount(level: number): number {
  return 1 + [5, 11, 17].filter((l) => level >= l).length;
}

export function cantripAttacks(
  spells: readonly SpellLike[],
  caster: Caster,
): CantripAttack[] {
  const rows: CantripAttack[] = [];
  for (const s of spells) {
    const dice = /^(\d+)d(\d+)/.exec(s.damage_dice ?? "");
    if (s.level !== 0 || !dice || !s.attack_type) continue;
    const save = /^(\w+) save$/i.exec(s.attack_type.trim());
    rows.push({
      ...cantripRoll(
        s.name,
        save,
        Number(dice[1]) * cantripDiceCount(caster.level),
        dice[2],
        caster,
      ),
      damageType: s.damage_type,
    });
  }
  return rows;
}

/** One cantrip's numbers, with the effects that apply to it by name. */
function cantripRoll(
  name: string,
  save: RegExpExecArray | null,
  count: number,
  sides: string,
  caster: Caster,
): Omit<CantripAttack, "damageType"> {
  const mod = caster.modFor?.(name) ?? caster.spellMod;
  return {
    name,
    kind: save ? "save" : "attack",
    bonus: save ? null : mod + caster.proficiencyBonus,
    dc: save ? 8 + mod + caster.proficiencyBonus : null,
    saveAbility: save ? save[1].toLowerCase() : null,
    dice: `${String(count)}d${sides}`,
    damageMod: caster.damageBonus?.(name) ?? 0,
    notes: caster.notesFor?.(name) ?? [],
  };
}
