import { useAuth } from "@/core/context/AuthContext";
import { useCampaign } from "@/core/context/CampaignContext";
import { ownTargets, useRollRequests } from "@/core/hooks/useRollRequests";
import { rollLabel } from "@/core/lib/rollRequests";
import type { WaitingRoll } from "@/core/components/rolls/WaitingRolls";

/**
 * The open campaign's rolls still waiting on this user's own characters
 * (R21), the DM's included (decision 0093). The DM reads other players'
 * answers on the campaign page instead.
 */
export function useWaitingRolls(): WaitingRoll[] {
  const { campaign } = useCampaign();
  const { user } = useAuth();
  const requests = useRollRequests(campaign?.id);
  const waiting = ownTargets(requests, user?.id).filter(
    ({ t }) => t.status === "waiting",
  );
  return waiting.map(({ r, t }) => ({
    targetId: t.id,
    characterId: t.character_id,
    characterName: t.characterName ?? "Your character",
    label: rollLabel(r),
  }));
}
