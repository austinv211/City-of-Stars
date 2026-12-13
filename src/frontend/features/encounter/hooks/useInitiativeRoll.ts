import { useState } from "react";
import { supabase } from "@/lib/supabase";
import {
  abilityModifier,
  deriveStats,
  finalAbilityScores,
} from "@/features/characters/types/character.types";
import { useCharacter } from "@/features/characters/hooks/useCharacter";
import { useSheetRules } from "@/features/characters/hooks/useSheetRules";
import {
  exhaustionD20Penalty,
  halfProficiencyBonus,
  hasJackOfAllTrades,
} from "@/features/characters/data/rules2024";
import { useDice } from "../context/DiceContext";
import type { EncounterParticipant } from "../types/encounter.types";

/**
 * Initiative = DEX mod, plus Jack of All Trades (Bard 2+), Alert and any
 * exhaustion penalty, sourced live from the character sheet when available.
 */
function useInitiativeModifier(own: EncounterParticipant) {
  const { character } = useCharacter(own.character_id ?? undefined);
  const rules = useSheetRules(character);
  let initMod = abilityModifier(own.dex_score ?? 10);
  if (character?.ability_scores) {
    const final = finalAbilityScores(
      character.ability_scores,
      character.ability_scores.background_bonus_primary,
      character.ability_scores.background_bonus_secondary,
    );
    const d = deriveStats(final, character.level);
    initMod = d.initiative;
    if (hasJackOfAllTrades(character.class, character.level))
      initMod += halfProficiencyBonus(d.proficiencyBonus);
    initMod += exhaustionD20Penalty(character.exhaustion);
    initMod += rules.effects.initiative; // Alert
  }
  return {
    initMod,
    modLabel: initMod >= 0 ? `+${String(initMod)}` : String(initMod),
    // Until the sheet and its rules load, the bonus could still change (Alert).
    loading: own.character_id != null && (!character || !rules.ready),
  };
}

/** Rolls the player's initiative, stores it, and reorders the turn order. */
export function useInitiativeRoll(
  encounterId: string,
  campaignId: string,
  own: EncounterParticipant,
) {
  const { rollPool } = useDice();
  const [rolling, setRolling] = useState(false);
  const [surprised, setSurprised] = useState(false);
  const { initMod, modLabel, loading } = useInitiativeModifier(own);

  async function roll() {
    if (rolling || loading) return;
    setRolling(true);
    try {
      const total = await rollPool({
        campaignId,
        encounterId,
        characterName: own.nickname ?? own.name,
        rolledByDm: false,
        context: { kind: "initiative", actorId: own.id },
        pool: [{ sides: 20, count: 1 }],
        modifier: initMod,
        advantage: false,
        disadvantage: surprised, // 2024: a surprised creature has disadvantage on Initiative
        rollType: "Initiative",
      });
      await supabase
        .from("encounter_participants")
        .update({ initiative_score: total, has_rolled_initiative: true })
        .eq("id", own.id);
      await supabase.rpc("reorder_initiative", { p_encounter_id: encounterId });
    } finally {
      setRolling(false);
    }
  }

  return { roll, rolling, loading, modLabel, surprised, setSurprised };
}
