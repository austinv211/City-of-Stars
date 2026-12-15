import { createContext, useContext, type ReactNode } from "react";
import { useCampaign } from "@/core/context/CampaignContext";
import type { AddOnEntry } from "./contract";
import { useCampaignAddOns, type CampaignAddOns } from "./useCampaignAddOns";

/**
 * The add-on registry, handed in from the app level (decision 0052) so core
 * and features never import `src/frontend/addons/` (R2).
 */
const RegistryContext = createContext<AddOnEntry[]>([]);

const NONE: CampaignAddOns = {
  rows: [],
  modules: [],
  paused: [],
  loading: false,
  reload: () => undefined,
};

/** The current campaign's add-ons, fetched once for every slot on the page. */
const CurrentContext = createContext<CampaignAddOns>(NONE);

function CurrentCampaignAddOns({ children }: { children: ReactNode }) {
  const { campaign } = useCampaign();
  const registry = useContext(RegistryContext);
  const value = useCampaignAddOns(campaign?.id, registry);
  return <CurrentContext.Provider value={value}>{children}</CurrentContext.Provider>;
}

/** Wrap inside CampaignProvider. */
export function AddOnsProvider({
  registry,
  children,
}: {
  registry: AddOnEntry[];
  children: ReactNode;
}) {
  return (
    <RegistryContext.Provider value={registry}>
      <CurrentCampaignAddOns>{children}</CurrentCampaignAddOns>
    </RegistryContext.Provider>
  );
}

export function useAddOnRegistry(): AddOnEntry[] {
  return useContext(RegistryContext);
}

/** The current campaign's add-ons, from AddOnsProvider. */
export function useCurrentAddOns(): CampaignAddOns {
  return useContext(CurrentContext);
}
