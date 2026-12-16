import { supabase } from "@/lib/supabase";
import type { Json } from "@/types/database";
import type { Transformation } from "../types/character.types";
import { WILD_SHAPE, type EncounterTurn } from "./wildShapeRules";

/** Uses left, or null when the sheet doesn't track them. */
export async function wildShapeUses(
  characterId: string,
): Promise<{ id: string; current: number } | null> {
  const { data } = await supabase
    .from("character_resources")
    .select("id, current")
    .eq("character_id", characterId)
    .eq("name", WILD_SHAPE)
    .maybeSingle();
  return data;
}

export async function spendWildShapeUse(use: { id: string; current: number }) {
  const { error } = await supabase
    .from("character_resources")
    .update({ current: use.current - 1 })
    .eq("id", use.id);
  if (error) throw error;
}

/**
 * The character's place in the campaign's running encounter (R1a): whose
 * turn it is and whether its Bonus Action is spent. Null when it isn't in one.
 */
export async function encounterTurn(
  encounterId: string | null,
  characterId: string,
): Promise<(EncounterTurn & { participantId: string }) | null> {
  if (!encounterId) return null;
  const { data: encounter } = await supabase
    .from("encounters")
    .select("status, current_participant_id")
    .eq("id", encounterId)
    .maybeSingle<{ status: string; current_participant_id: string | null }>();
  const { data: participant } = await supabase
    .from("encounter_participants")
    .select("id, bonus_used")
    .eq("encounter_id", encounterId)
    .eq("character_id", characterId)
    .maybeSingle<{ id: string; bonus_used: boolean }>();
  if (encounter?.status !== "active" || !participant) return null;
  return {
    participantId: participant.id,
    myTurn: encounter.current_participant_id === participant.id,
    bonusUsed: participant.bonus_used,
  };
}

/** Shape-shifting and leaving a form each take the Bonus Action (R1a). */
export async function spendBonusAction(participantId: string) {
  const { error } = await supabase
    .from("encounter_participants")
    .update({ bonus_used: true })
    .eq("id", participantId);
  if (error) throw error;
}

/** Starts or ends a form (decision 0053), with Temporary HP when starting. */
export async function saveForm(
  characterId: string,
  values: { transformation: Transformation | null; hp_temp?: number },
) {
  const { error } = await supabase
    .from("characters")
    // A Transformation is plain JSON; the generated type can't say so.
    .update({ ...values, transformation: values.transformation as unknown as Json })
    .eq("id", characterId);
  if (error) throw error;
}
