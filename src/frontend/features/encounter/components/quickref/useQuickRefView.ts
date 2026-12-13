import { useSpellSlots } from "@/features/characters/hooks/useSpellSlots";
import { useCharacterDetails } from "@/features/characters/hooks/useCharacterDetails";
import { useAttackList } from "@/features/characters/hooks/useAttackList";
import { useSheetRules } from "@/features/characters/hooks/useSheetRules";
import { inForm } from "@/features/characters/lib/shapeShift";
import {
  deriveStats,
  finalAbilityScores,
  type CharacterSpell,
  type CharacterWithScores,
} from "@/features/characters/types/character.types";
import { CLASSES } from "@/features/characters/data/dnd2024.constants";
import {
  halfProficiencyBonus,
  hasJackOfAllTrades,
} from "@/features/characters/data/rules2024";
import type { SheetEffects } from "@/features/characters/lib/sheetEffects";
import type { DamageResult } from "../../hooks/useEncounterParticipants";
import { useQuickRefDetails } from "../../hooks/useQuickRefDetails";
import type { EncounterParticipant } from "../../types/encounter.types";
import { ABBRS, ABILITIES, SKILL_ABILITY } from "./quickRefData";

export interface QuickRefProps {
  character: CharacterWithScores;
  participant: EncounterParticipant;
  onApplyDamage: (
    amount: number,
    type: string | null,
    opts?: { crit?: boolean },
  ) => Promise<DamageResult>;
  onHeal: (amount: number) => void;
  onSetConcentration: (spell: string | null) => void;
}

const TEN = {
  strength: 10,
  dexterity: 10,
  constitution: 10,
  intelligence: 10,
  wisdom: 10,
  charisma: 10,
};

/** Scores, modifiers, initiative, saves and skill bonuses. */
function quickRefStats(character: CharacterWithScores, effects: SheetEffects) {
  const scores = character.ability_scores;
  const final = finalAbilityScores(
    scores ?? TEN,
    scores?.background_bonus_primary,
    scores?.background_bonus_secondary,
  );
  const derived = deriveStats(final, character.level);
  const mods = derived.modifiers;
  const joat = hasJackOfAllTrades(character.class, character.level);
  const joatBonus = joat ? halfProficiencyBonus(derived.proficiencyBonus) : 0;
  const classData = CLASSES.find((c) => c.name === character.class);
  const skillMod = (skill: string) => {
    const idx = ABBRS.indexOf(SKILL_ABILITY[skill] as (typeof ABBRS)[number]);
    const base = idx >= 0 ? mods[ABILITIES[idx]] : 0;
    const prof = character.proficiencies.find((p) => p.skill === skill);
    if (!prof) return base;
    return base + derived.proficiencyBonus * (prof.is_expertise ? 2 : 1);
  };
  return {
    final,
    derived,
    mods,
    joat,
    initiativeMod: derived.initiative + joatBonus + effects.initiative,
    hitDieSize: classData?.hitDie ?? 8,
    saveProfAbbrs: (classData?.savingThrows ?? []).map(
      (a) => ABBRS[ABILITIES.indexOf(a)],
    ),
    proficientSkills: character.proficiencies.filter((p) => p.skill in SKILL_ABILITY),
    skillMod,
  };
}

const positive = <T extends { v: number | null }>(rows: T[]) =>
  rows.filter((r) => (r.v ?? 0) > 0);

/** Senses, extra speeds and damage or condition defenses worth listing. */
function quickRefTraits(c: CharacterWithScores) {
  const senses = positive([
    { label: "Darkvision", v: c.darkvision },
    { label: "Blindsight", v: c.blindsight },
    { label: "Tremorsense", v: c.tremorsense },
    { label: "Truesight", v: c.truesight },
  ]);
  const movement = positive([
    { label: "Fly", v: c.fly_speed },
    { label: "Swim", v: c.swim_speed },
    { label: "Climb", v: c.climb_speed },
    { label: "Burrow", v: c.burrow_speed },
  ]);
  const defenses = [
    { label: "Resistances", v: c.damage_resistances },
    { label: "Immunities", v: c.damage_immunities },
    { label: "Vulnerabilities", v: c.damage_vulnerabilities },
    { label: "Condition Immune", v: c.condition_immunities },
  ].filter((d) => d.v.length > 0);
  return {
    senses,
    movement,
    defenses,
    hasDefSenses: defenses.length > 0 || senses.length > 0 || movement.length > 0,
  };
}

function spellGroups(spells: CharacterSpell[]) {
  const preparedSpells = spells.filter((s) => s.level > 0 && s.is_prepared);
  return {
    cantrips: spells.filter((s) => s.level === 0),
    preparedSpells,
    spellLevels: [...new Set(preparedSpells.map((s) => s.level))].sort((a, b) => a - b),
  };
}

function hasStatusOf(p: EncounterParticipant) {
  return (
    p.conditions.length > 0 ||
    p.exhaustion > 0 ||
    p.heroic_inspiration ||
    !!p.concentrating_on
  );
}

/** Everything the quick reference's sections show, worked out once. */
export function useQuickRefView({
  character: stored,
  participant,
  ...handlers
}: QuickRefProps) {
  // Stored attacks plus a live row per carried weapon (decision 0013).
  const details = useCharacterDetails(stored.id);
  const attacks = useAttackList(stored, details.attacks, details.inventory);
  const rules = useSheetRules(stored);
  // Shape-shifted, the form's AC, speeds and physical scores show (decision 0020).
  const character = rules.form ? inForm(stored, rules.form) : stored;
  const { spells, resources, features } = useQuickRefDetails(stored.id);
  const { slots, expend, recover } = useSpellSlots(
    character.id,
    character.class,
    character.level,
    character.subclass,
  );
  const hpCurrent = character.hp_current ?? participant.hp_current;
  return {
    ...handlers,
    character,
    participant,
    attacks,
    resources,
    features,
    slots,
    expend,
    recover,
    hasSpellSlots: slots.some((s) => s.slots_total > 0),
    conditions: participant.conditions,
    hasStatus: hasStatusOf(participant),
    hpCurrent,
    hpMax: character.hp_max ?? participant.hp_max,
    isDying: hpCurrent <= 0,
    ...quickRefStats(character, rules.effects),
    ...quickRefTraits(character),
    ...spellGroups(spells),
  };
}

export type QuickRefView = ReturnType<typeof useQuickRefView>;
