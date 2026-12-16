import { useContext, useEffect, type ReactNode } from "react";
import { useCampaign } from "@/core/context/CampaignContext";
import { syncAddOnBundle } from "@/core/lib/addonsApi";
import { CurrentContext, RegistryContext } from "./addOnsState";
import type { AddOn, AddOnEntry } from "./contract";
import { useCampaignAddOns } from "./useCampaignAddOns";

/** Campaign and add-on pairs already synced this session. */
const synced = new Set<string>();

const hasBundle = (m: AddOn) =>
  Boolean(
    m.mechanics.meters?.length ||
    m.mechanics.abilities?.length ||
    m.mechanics.triggers?.length,
  );

/**
 * The DM's app installs the mechanics of an add-on switched on before its
 * module had any, once a session (decision 0060).
 */
function useSyncBundles(
  campaignId: string | undefined,
  isDM: boolean,
  modules: AddOn[],
) {
  useEffect(() => {
    if (!campaignId || !isDM) return;
    for (const m of modules.filter(hasBundle)) {
      const key = `${campaignId}:${m.id}`;
      if (synced.has(key)) continue;
      synced.add(key);
      syncAddOnBundle(campaignId, m.id, m.mechanics).catch((e: unknown) => {
        synced.delete(key);
        console.warn(`Add-on ${m.id} mechanics not installed`, e);
      });
    }
  }, [campaignId, isDM, modules]);
}

function CurrentCampaignAddOns({ children }: { children: ReactNode }) {
  const { campaign, isDM } = useCampaign();
  const registry = useContext(RegistryContext);
  const value = useCampaignAddOns(campaign?.id, registry);
  useSyncBundles(campaign?.id, isDM, value.modules);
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
