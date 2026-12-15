import { useCampaign } from "@/core/context/CampaignContext";
import { useCharacterNames } from "@/core/hooks/useCharacterNames";
import { useRollRequests } from "@/core/hooks/useRollRequests";
import { rollLabel } from "@/core/lib/rollRequests";
import type { WaitingRoll } from "@/core/components/rolls/WaitingRolls";

/**
 * The open campaign's rolls still waiting on this player (R21). RLS gives a
 * player only their own characters' targets; the DM gets none here, as the
 * DM reads answers on the campaign page instead.
 */
export function useWaitingRolls(): WaitingRoll[] {
  const { campaign, isDM } = useCampaign();
  const requests = useRollRequests(isDM ? undefined : campaign?.id);
  const waiting = requests.flatMap((r) =>
    r.targets.filter((t) => t.status === "waiting").map((t) => ({ r, t })),
  );
  const names = useCharacterNames(campaign?.id, waiting.length > 0);
  return waiting.map(({ r, t }) => ({
    targetId: t.id,
    characterId: t.character_id,
    characterName: names[t.character_id] ?? "Your character",
    label: rollLabel(r),
  }));
}
