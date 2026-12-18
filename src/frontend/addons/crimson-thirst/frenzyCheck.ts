import type { NewRollRequest } from "@/addons/sdk";
import { FRENZY_DC } from "./meta";

/** What the player reads with the save, from the sheet or the database. */
export const FRENZY_MESSAGE = "Frenzy check: Hunger is 5. Fail and you frenzy.";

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
    message: FRENZY_MESSAGE,
    onFail: { meter_id: frenzyMeterId, value: 1 },
    ...more,
  };
}
