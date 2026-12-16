import type { NewRollRequest } from "@/addons/sdk";
import { FRENZY_DC } from "./meta";

/**
 * The frenzy save (R3): DC 15 Wisdom, shown to the player, and a failure
 * sets the frenzy meter, applied by the database with the answer (R4,
 * decision 0081).
 */
export function frenzyCheck(
  campaignId: string,
  characterId: string,
  frenzyMeterId: string,
  more: Pick<NewRollRequest, "encounterId" | "key"> = {},
): NewRollRequest {
  return {
    campaignId,
    characterIds: [characterId],
    kind: "save",
    ability: "wisdom",
    dc: FRENZY_DC,
    showDc: true,
    advantage: "normal",
    message: "Frenzy check: Hunger is 5. Fail and you frenzy.",
    onFail: { meter_id: frenzyMeterId, value: 1 },
    ...more,
  };
}
