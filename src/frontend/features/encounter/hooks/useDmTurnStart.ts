import { useEffect, useRef } from "react";
import { supabase } from "@/lib/supabase";
import { useCampaign } from "@/core/context/CampaignContext";
import { useAddOnHooks } from "@/core/addons/useAddOnHooks";
import type { Encounter } from "../types/encounter.types";

type TurnOf = Pick<
  Encounter,
  "id" | "campaign_id" | "round" | "current_participant_id"
>;

/**
 * Tells add-ons of each new turn on the DM's screens, however it moved: a
 * player's End Turn included (decision 0081). The turn the screen opened on
 * isn't new, so reloading never repeats a turn's work.
 */
export function useDmTurnStart(encounter: TurnOf | null) {
  const { isDM } = useCampaign();
  const runAddOnHook = useAddOnHooks();
  const seen = useRef<string | null>(null);
  const participantId = encounter?.current_participant_id ?? null;
  // "none" before combat starts, so the fight's first turn counts as new.
  const turn = encounter
    ? `${encounter.id}:${String(encounter.round)}:${participantId ?? "none"}`
    : null;

  useEffect(() => {
    if (!encounter || !turn || seen.current === turn) return;
    const first = !seen.current?.startsWith(`${encounter.id}:`);
    seen.current = turn;
    if (first || !isDM || !participantId) return;
    void supabase
      .from("encounter_participants")
      .select("character_id")
      .eq("id", participantId)
      .maybeSingle<{ character_id: string | null }>()
      .then(({ data }) =>
        runAddOnHook("onTurnStartDM", {
          campaignId: encounter.campaign_id,
          encounterId: encounter.id,
          round: encounter.round,
          participantId,
          characterId: data?.character_id ?? null,
        }),
      );
    // The turn's key names everything the effect reads.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [turn, isDM]);
}
