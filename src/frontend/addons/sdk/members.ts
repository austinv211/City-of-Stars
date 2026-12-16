import { supabase } from "@/lib/supabase";
import { useCurrentAddOns } from "@/core/addons/addOnsState";

/**
 * Adds a character to, or removes them from, the add-on's rows that apply
 * to chosen characters (decision 0077). The database lets the DM change
 * anyone, and an owner add their own new character when the DM allows it.
 */
export async function setAddOnMember(
  campaignId: string,
  addonId: string,
  characterId: string,
  member: boolean,
): Promise<void> {
  const { error } = await supabase.rpc("set_addon_member", {
    p_campaign_id: campaignId,
    p_addon_id: addonId,
    p_character_id: characterId,
    p_member: member,
  });
  if (error) throw new Error(error.message);
}

/** Whether the character is one of the add-on's chosen characters (decision 0077). */
export async function isAddOnMember(
  campaignId: string,
  addonId: string,
  characterId: string,
): Promise<boolean> {
  const { data } = await supabase
    .from("campaign_meters")
    .select("id")
    .eq("campaign_id", campaignId)
    .eq("addon_id", addonId)
    .eq("all_characters", false)
    .contains("character_ids", [characterId])
    .limit(1);
  return (data ?? []).length > 0;
}

/** The DM's settings for an add-on in the current campaign, as stored. */
export function useAddOnSettings(addonId: string): Record<string, unknown> {
  const { rows } = useCurrentAddOns();
  return rows.find((r) => r.addon_id === addonId)?.settings ?? {};
}
