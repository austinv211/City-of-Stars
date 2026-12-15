import { useCallback } from "react";
import { useCampaign } from "@/core/context/CampaignContext";
import { runHook } from "./addons";
import { useCurrentAddOns } from "./addOnsState";
import type { HookContext, HookName } from "./contract";

/** Calls a hook on each of the current campaign's add-ons (R1). */
export function useAddOnHooks() {
  const { modules } = useCurrentAddOns();
  return useCallback(
    <K extends HookName>(name: K, ctx: HookContext[K]) => runHook(modules, name, ctx),
    [modules],
  );
}

/** A character's portrait, swapped by the first add-on that has one (R1). */
export function useAddOnPortrait(campaignId: string | undefined, characterId: string) {
  const { modules } = useCurrentAddOns();
  const { campaign } = useCampaign();
  if (!campaignId || campaignId !== campaign?.id) return undefined;
  for (const addon of modules) {
    try {
      const url = addon.hooks?.characterPortrait?.({ campaignId, characterId });
      if (url) return url;
    } catch (error) {
      console.warn(`Add-on ${addon.id}: characterPortrait failed`, error);
    }
  }
  return undefined;
}
