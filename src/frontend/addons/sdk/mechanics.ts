import { useMemo } from "react";
import { useDmView } from "@/core/hooks/useDmView";
import { meterValue, useMechanics } from "@/core/hooks/useMechanics";
import { appliesTo, type AbilityDetails } from "@/core/lib/mechanics";
import {
  activateAbility,
  setMeterValue,
  withdrawAbilityRequest,
} from "@/core/lib/mechanicsApi";
import { CLASSES } from "@/features/characters/data/dnd2024.constants";
import { exhaustionD20Penalty } from "@/features/characters/data/rules2024";
import { useCharacter } from "@/features/characters/hooks/useCharacter";
import { finalAbilityScores } from "@/features/characters/types/character.types";
import { abilityModifier } from "@/lib/abilityScore";
import { proficiencyBonus } from "@/lib/ruleset/engine.grants";

/**
 * An add-on's own meters and abilities in a campaign, found by their bundle
 * keys, live (decision 0060). Values and requests are a character's.
 */
export function useAddOnMechanics(campaignId: string, addonId: string) {
  const m = useMechanics(campaignId);
  return useMemo(() => {
    const own = <T extends { addon_id: string | null; addon_key: string | null }>(
      rows: T[],
      key: string,
    ) => rows.find((r) => r.addon_id === addonId && r.addon_key === key) ?? null;
    const meter = (key: string) => own(m.meters, key);
    const ability = (key: string) => own(m.abilities, key);
    return {
      loading: m.loading,
      meter,
      ability,
      /** Whether the add-on's meter applies to the character (decision 0077). */
      appliesTo: (key: string, characterId: string) => {
        const row = meter(key);
        return !!row && appliesTo(row, characterId);
      },
      /** Sets a character's value of the meter: the DM only, as the database checks. */
      setValue: async (key: string, characterId: string, value: number) => {
        const row = meter(key);
        if (!row) throw new Error("This meter isn't installed in the campaign.");
        await setMeterValue(row.id, value, characterId);
        m.reload();
      },
      /** A character's value of the add-on's meter, or its start value. */
      value: (key: string, characterId: string) => {
        const row = meter(key);
        return row ? meterValue(m.values, row, characterId).value : 0;
      },
      /** The character's request for the ability still waiting on the DM. */
      openRequest: (key: string, characterId: string) => {
        const row = ability(key);
        return (
          m.requests.find(
            (r) => r.ability_id === row?.id && r.character_id === characterId,
          ) ?? null
        );
      },
      /** Uses the ability: applied, or a request when the DM decides. */
      use: async (key: string, characterId: string, details?: AbilityDetails) => {
        const row = ability(key);
        if (!row) throw new Error("This ability isn't installed in the campaign.");
        const result = await activateAbility(row.id, characterId, details);
        m.reload();
        return result;
      },
      /** The character's player takes back its waiting request (#60, decision 0097). */
      withdraw: async (key: string, characterId: string) => {
        const row = ability(key);
        const request = m.requests.find(
          (r) => r.ability_id === row?.id && r.character_id === characterId,
        );
        if (!request) return;
        await withdrawAbilityRequest(request.id);
        m.reload();
      },
    };
  }, [m, addonId]);
}

/**
 * Whether to show DM powers: the campaign's DM, on a DM route. A DM on a
 * player page, such as their own character's sheet, is a player there
 * (decision 0093).
 */
export function useIsDM(): boolean {
  return useDmView();
}

/**
 * A character's numbers an add-on works from, live: name, level, HP,
 * walking speed, Wisdom and Constitution modifiers, Wisdom saving throw,
 * proficiency bonus, Hit Die size and current form.
 */
export function useCharacterBasics(characterId: string) {
  const { character } = useCharacter(characterId);
  return useMemo(() => {
    if (!character) return null;
    const s = character.ability_scores;
    const final = s
      ? finalAbilityScores(s, s.background_bonus_primary, s.background_bonus_secondary)
      : null;
    return {
      name: character.name,
      className: character.class,
      level: character.level,
      hpCurrent: character.hp_current ?? 0,
      hpMax: character.hp_max ?? 0,
      walkSpeed: character.speed,
      wisdomMod: abilityModifier(final?.wisdom ?? 10),
      wisdomSave:
        abilityModifier(final?.wisdom ?? 10) +
        (character.saving_throw_proficiencies.includes("wisdom")
          ? proficiencyBonus(character.level)
          : 0) +
        exhaustionD20Penalty(character.exhaustion),
      conMod: abilityModifier(final?.constitution ?? 10),
      hitDie: CLASSES.find((c) => c.name === character.class)?.hitDie ?? 8,
      proficiency: proficiencyBonus(character.level),
      transformation: character.transformation,
    };
  }, [character]);
}
