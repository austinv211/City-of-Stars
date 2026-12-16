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

/** A character in the campaign, as a picker lists them. */
export interface CampaignCharacter {
  id: string;
  name: string;
  level: number;
}

/** The campaign's characters by name, or only its Druids. */
function useRoster(campaignId: string, druidsOnly: boolean): CampaignCharacter[] {
  const [roster, setRoster] = useState<CampaignCharacter[]>([]);
  useEffect(() => {
    let live = true;
    let query = supabase
      .from("characters")
      .select("id, name, level")
      .eq("campaign_id", campaignId);
    if (druidsOnly) query = query.ilike("class", "druid");
    void query.order("name").then(({ data }) => {
      if (live) setRoster(data ?? []);
    });
    return () => {
      live = false;
    };
  }, [campaignId, druidsOnly]);
  return roster;
}

/** The campaign's Druids, by name. */
export function useCampaignDruids(campaignId: string): CampaignCharacter[] {
  return useRoster(campaignId, true);
}

/** Every character in the campaign, by name: Polymorph's targets (0069). */
export function useCampaignCharacters(campaignId: string): CampaignCharacter[] {
  return useRoster(campaignId, false);
}

/** Whether the character has a spell, by name, on their list. */
export function useKnowsSpell(characterId: string, spell: string): boolean {
  const [knows, setKnows] = useState(false);
  useEffect(() => {
    let live = true;
    void supabase
      .from("character_spells")
      .select("id")
      .eq("character_id", characterId)
      .ilike("name", spell)
      .limit(1)
      .then(({ data }) => {
        if (live) setKnows((data ?? []).length > 0);
      });
    return () => {
      live = false;
    };
  }, [characterId, spell]);
  return knows;
}

/**
 * Puts on a disguise, or drops it with null (decision 0070). RLS limits it
 * to the character's owner or the DM.
 */
export async function setDisguise(
  characterId: string,
  disguise: { name: string; art?: string } | null,
): Promise<void> {
  const { data } = await supabase.auth.getSession();
  const by = data.session?.user.id ?? null;
  const transformation = disguise
    ? {
        kind: "disguise",
        form: disguise.name,
        ...(disguise.art ? { art: disguise.art } : {}),
        started_at: new Date().toISOString(),
        by,
      }
    : null;
  const { error } = await supabase
    .from("characters")
    .update({ transformation })
    .eq("id", characterId);
  if (error) throw new Error(error.message);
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
