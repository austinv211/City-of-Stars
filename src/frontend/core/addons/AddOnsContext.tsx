import { useContext, type ReactNode } from "react";
import { useCampaign } from "@/core/context/CampaignContext";
import { CurrentContext, RegistryContext } from "./addOnsState";
import type { AddOnEntry } from "./contract";
import { useCampaignAddOns } from "./useCampaignAddOns";

function CurrentCampaignAddOns({ children }: { children: ReactNode }) {
  const { campaign } = useCampaign();
  const registry = useContext(RegistryContext);
  const value = useCampaignAddOns(campaign?.id, registry);
  return <CurrentContext.Provider value={value}>{children}</CurrentContext.Provider>;
}

/** The add-on registry and the current campaign's add-ons. Wrap inside CampaignProvider. */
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
