import { useLocation } from "react-router";
import { useWaitingRolls } from "@/core/hooks/useWaitingRolls";
import { RollBanner } from "./WaitingRolls";

/**
 * The waiting-roll banner on every page (R21), except the sheet of a
 * character who is asked: there the prompt itself is at the top.
 */
export function RollRequestBanner() {
  const { pathname } = useLocation();
  const rolls = useWaitingRolls().filter(
    (r) => pathname !== `/characters/${r.characterId}`,
  );
  return <RollBanner rolls={rolls} />;
}
