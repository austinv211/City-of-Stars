import { useLocation } from "react-router";
import { useCampaign } from "@/core/context/CampaignContext";

/**
 * Whether to show DM powers here: the campaign's DM, on a DM route
 * (decision 0093). Elsewhere a DM who plays a character acts as a player.
 * For "is this user the DM at all" (nav, guards, the inbox), read
 * `useCampaign().isDM`.
 */
export function useDmView(): boolean {
  const { isDM } = useCampaign();
  const { pathname } = useLocation();
  return isDM && (pathname === "/dm" || pathname.startsWith("/dm/"));
}
