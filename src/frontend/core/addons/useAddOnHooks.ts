import { useCallback, useEffect, useState } from "react";
import { useCampaign } from "@/core/context/CampaignContext";
import { restLimit, restSceneBy, runCreatedHooks, runHook } from "./addons";
import { useCurrentAddOns } from "./addOnsState";
import type { HookContext, HookName, RestContext } from "./contract";

/** Calls a hook on each of the current campaign's add-ons (R1). */
export function useAddOnHooks() {
  const { modules } = useCurrentAddOns();
  return useCallback(
    <K extends HookName>(name: K, ctx: HookContext[K]) => runHook(modules, name, ctx),
    [modules],
  );
}

/**
 * Tells each add-on about a rest, with the add-on that plays its own scene
 * for it, if one does (decision 0085).
 */
export function useRestHooks() {
  const { modules } = useCurrentAddOns();
  return useCallback(
    async (ctx: RestContext) => {
      const sceneBy = await restSceneBy(modules, ctx);
      await runHook(modules, "onRest", { ...ctx, sceneBy });
    },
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

/** Runs each add-on's onCharacterCreated with its creator choice (decision 0079). */
export function useCharacterCreatedHooks() {
  const { modules } = useCurrentAddOns();
  return useCallback(
    (ctx: { campaignId: string; characterId: string }, choices: Record<string, unknown>) =>
      runCreatedHooks(modules, ctx, choices),
    [modules],
  );
}

/**
 * Why the character's rests restore no HP or Hit Dice, from the current
 * campaign's add-ons, or null (decision 0079).
 */
export function useRestLimit(campaignId: string | null, characterId: string) {
  const { modules, loading } = useCurrentAddOns();
  const { campaign } = useCampaign();
  const [reason, setReason] = useState<string | null>(null);
  const current = campaignId !== null && campaignId === campaign?.id;
  useEffect(() => {
    if (!current || !campaignId) return;
    let live = true;
    void restLimit(modules, { campaignId, characterId }).then((r) => {
      if (live) setReason(r);
    });
    return () => {
      live = false;
    };
  }, [current, modules, campaignId, characterId]);
  /**
   * Asks again, as a rest begins: the DM may have changed things since the
   * sheet loaded, and a rest must never heal someone it shouldn't.
   */
  const check = useCallback(async () => {
    if (!current || !campaignId) return null;
    const r = await restLimit(modules, { campaignId, characterId });
    setReason(r);
    return r;
  }, [current, modules, campaignId, characterId]);
  return {
    reason: current ? reason : null,
    /** The campaign's add-ons are still loading, so the answer isn't known yet. */
    checking: current && loading,
    check,
  };
}
