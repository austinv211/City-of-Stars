import { toast } from "sonner";
import { useMechanics } from "@/core/hooks/useMechanics";
import { activateAbility } from "@/core/lib/mechanicsApi";
import type { CampaignActionEntry } from "../components/stage/EconomyBar";
import { abilitiesBySlot, type SlotCategory } from "../lib/encounterAbilities";
import type { EncounterParticipant } from "../types/encounter.types";

/** A combatant's campaign abilities as buttons for their slot rows (R8). */
export function useEncounterAbilities(
  campaignId: string,
  participant: EncounterParticipant,
  isDM: boolean,
): Partial<Record<SlotCategory, CampaignActionEntry[]>> {
  const characterId = participant.is_player ? participant.character_id : null;
  const { abilities } = useMechanics(characterId ? campaignId : undefined);
  if (!characterId) return {};
  const entries: Partial<Record<SlotCategory, CampaignActionEntry[]>> = {};
  for (const [slot, list] of Object.entries(
    abilitiesBySlot(abilities, characterId, isDM),
  )) {
    entries[slot as SlotCategory] = list.map((a) => ({
      id: `ability:${a.id}`,
      label: a.name,
      onUse: () => {
        activateAbility(a.id, characterId).then(
          (r) => {
            if (r.status === "requested") toast(`${a.name}: sent to the DM`);
          },
          (e: unknown) =>
            toast.error(e instanceof Error ? e.message : "That didn't go through."),
        );
      },
    }));
  }
  return entries;
}
