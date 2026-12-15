import { toast } from "sonner";
import { useMechanics } from "@/core/hooks/useMechanics";
import { activateAbility } from "@/core/lib/mechanicsApi";
import type { CampaignActionEntry, SlotCategory } from "../components/stage/EconomyBar";
import type { EncounterParticipant } from "../types/encounter.types";

const SLOTS: readonly string[] = ["action", "bonus", "reaction"];

/**
 * A combatant's campaign abilities by encounter slot (R8). Players get the
 * ones their character may use; the DM gets all of them for that character.
 */
export function useEncounterAbilities(
  campaignId: string,
  participant: EncounterParticipant,
  isDM: boolean,
): Partial<Record<SlotCategory, CampaignActionEntry[]>> {
  const characterId = participant.is_player ? participant.character_id : null;
  const { abilities } = useMechanics(characterId ? campaignId : undefined);
  if (!characterId) return {};
  const bySlot: Partial<Record<SlotCategory, CampaignActionEntry[]>> = {};
  for (const a of abilities) {
    const ok =
      a.enabled &&
      a.slot !== null &&
      SLOTS.includes(a.slot) &&
      (a.all_characters || a.character_ids.includes(characterId)) &&
      (isDM || a.who !== "dm");
    if (!ok) continue;
    const slot = a.slot as SlotCategory;
    (bySlot[slot] ??= []).push({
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
    });
  }
  return bySlot;
}
