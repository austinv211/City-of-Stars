import { supabase } from "@/lib/supabase";
import type { CharacterAbilityScores } from "@/features/characters/types/character.types";
import {
  NO_SNAPSHOT,
  SNAPSHOT_COLUMNS,
  scoreColumns,
  type CombatSnapshot,
} from "./participantRows";
import type { PartyEntry } from "./npcRows";

/**
 * Ends the campaign's other running or pending encounters. Templates are
 * never started, so they're left alone.
 */
export async function endOtherEncounters(campaignId: string, keepId: string) {
  await supabase
    .from("encounters")
    .update({ status: "completed", ended_at: new Date().toISOString() })
    .eq("campaign_id", campaignId)
    .eq("is_template", false)
    .neq("id", keepId)
    .in("status", ["active", "pending"]);
}

/**
 * Adds the party as combatants, each with their final ability scores (for
 * initiative and stat rolls) and their sheet's combat snapshot (conditions,
 * defenses, concentration, death saves), which the sync trigger keeps current.
 */
export async function addParty(encounterId: string, party: PartyEntry[]) {
  if (party.length === 0) return;
  const ids = party.map((p) => p.characterId);
  const [{ data: scoreRows }, { data: snapRows }] = await Promise.all([
    supabase.from("ability_scores").select("*").in("character_id", ids),
    supabase
      .from("characters")
      .select(`id, ${SNAPSHOT_COLUMNS.join(", ")}`)
      .in("id", ids),
  ]);
  const scores = new Map(
    (
      (scoreRows ?? []) as unknown as (CharacterAbilityScores & {
        character_id: string;
      })[]
    ).map((s) => [s.character_id, s]),
  );
  const snapshots = new Map(
    ((snapRows ?? []) as unknown as ({ id: string } & CombatSnapshot)[]).map(
      ({ id, ...snap }) => [id, snap],
    ),
  );
  await supabase.from("encounter_participants").insert(
    party.map((p, idx) => ({
      encounter_id: encounterId,
      character_id: p.characterId,
      name: p.name,
      portrait_url: p.portraitUrl,
      art_url: p.artUrl,
      hp_current: p.hp,
      hp_max: p.hpMax,
      hp_temp: p.hpTemp,
      ac: p.ac,
      initiative_score: 0,
      initiative_order: 100 + idx,
      is_player: true,
      owner_id: p.ownerId,
      ...(snapshots.get(p.characterId) ?? NO_SNAPSHOT),
      ...scoreColumns(scores.get(p.characterId)),
    })),
  );
}

/**
 * A starting HP the DM changed goes onto the sheet too; otherwise the sync
 * trigger would copy the old value back over it on the next HP change.
 */
export async function saveChangedStartingHp(party: PartyEntry[]) {
  await Promise.all(
    party
      .filter((p) => p.hp !== p.sheetHp)
      .map((p) =>
        supabase
          .from("characters")
          .update({ hp_current: p.hp })
          .eq("id", p.characterId),
      ),
  );
}

export async function markStarted(encounterId: string) {
  await supabase
    .from("encounters")
    .update({ status: "active", started_at: new Date().toISOString() })
    .eq("id", encounterId);
}
