import { createContext, useContext } from "react";
import type { AddOnEntry } from "./contract";
import type { CampaignAddOns } from "./useCampaignAddOns";

/**
 * The add-on registry, handed in from the app level (decision 0052) so core
 * and features never import `src/frontend/addons/` (R2).
 */
export const RegistryContext = createContext<AddOnEntry[]>([]);

const NONE: CampaignAddOns = {
  rows: [],
  modules: [],
  paused: [],
  loading: false,
  reload: () => undefined,
};

/** The current campaign's add-ons, fetched once for every slot on the page. */
export const CurrentContext = createContext<CampaignAddOns>(NONE);

export function useAddOnRegistry(): AddOnEntry[] {
  return useContext(RegistryContext);
}

/** The current campaign's add-ons, from AddOnsProvider. */
export function useCurrentAddOns(): CampaignAddOns {
  return useContext(CurrentContext);
}
