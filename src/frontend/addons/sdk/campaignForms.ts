import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";
import { readData } from "@/core/addons/addons";
import { useCurrentAddOns } from "@/core/addons/addOnsState";
import { useCampaign } from "@/core/context/CampaignContext";
import type { AddOn } from "@/core/addons/contract";
import { saveAddOnCampaignData } from "@/core/lib/addonsApi";
import { useRuleset } from "@/features/characters/hooks/useRuleset";
import type { MonsterContent } from "@/lib/ruleset/schema";
import { crValue } from "@/lib/ruleset/wildShape";

/**
 * The current campaign's data for the add-on (decision 0064), migrated to
 * its version, and a save for the DM. Changes arrive with the campaign's
 * add-on rows.
 */
export function useCampaignAddOnData<T>(
  addon: Pick<AddOn, "id" | "version" | "migrate">,
  fallback: T,
) {
  const { rows, reload } = useCurrentAddOns();
  const campaignId = useCampaign().campaign?.id;
  const row = rows.find((r) => r.addon_id === addon.id);
  const data = useMemo(
    () => (row ? ((readData(addon, row) ?? fallback) as T) : fallback),
    // fallback is a default, not an input
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [addon, row],
  );
  const save = useCallback(
    async (next: T) => {
      if (!campaignId) throw new Error("No campaign is open.");
      await saveAddOnCampaignData(campaignId, addon.id, next, addon.version);
      reload();
    },
    [addon, campaignId, reload],
  );
  return { data, save };
}

/** A Druid in the campaign. */
export interface CampaignDruid {
  id: string;
  name: string;
  level: number;
}

/** The campaign's Druids, by name. */
export function useCampaignDruids(campaignId: string): CampaignDruid[] {
  const [druids, setDruids] = useState<CampaignDruid[]>([]);
  useEffect(() => {
    let live = true;
    void supabase
      .from("characters")
      .select("id, name, level")
      .eq("campaign_id", campaignId)
      .ilike("class", "druid")
      .order("name")
      .then(({ data }) => {
        if (live) setDruids(data ?? []);
      });
    return () => {
      live = false;
    };
  }, [campaignId]);
  return druids;
}

/** The ruleset's Beasts, lowest CR first, to start a form from. */
export function useBeasts(): MonsterContent[] {
  const { ruleset } = useRuleset();
  return useMemo(
    () =>
      (ruleset?.all("monster") ?? [])
        .filter((m) => m.type.startsWith("Beast"))
        .sort((a, b) => crValue(a.cr) - crValue(b.cr) || a.name.localeCompare(b.name)),
    [ruleset],
  );
}
