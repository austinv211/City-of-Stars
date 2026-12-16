import { supabase } from "@/lib/supabase";
import type { AddOnBundle } from "@/core/addons/contract";
import type { Json } from "@/types/database";

export interface CampaignAddOnRow {
  addon_id: string;
  enabled: boolean;
  settings: Record<string, unknown>;
  data: unknown;
  data_version: number;
}

export interface AddOnNotice {
  id: string;
  addon_id: string;
  enabled: boolean;
  created_by: string | null;
  created_at: string;
}

function addOnError(code: string | undefined): string {
  return code === "42501"
    ? "Only the DM can change add-ons."
    : "That didn't go through. Try again.";
}

async function call(p: PromiseLike<{ error: { code?: string } | null }>) {
  const { error } = await p;
  if (error) throw new Error(addOnError(error.code));
}

export async function fetchCampaignAddOns(
  campaignId: string,
): Promise<CampaignAddOnRow[]> {
  const { data } = await supabase
    .from("campaign_addons")
    .select("addon_id, enabled, settings, data, data_version")
    .eq("campaign_id", campaignId);
  return data ?? [];
}

/** Switches an add-on on, installing its mechanics the first time (R4). */
export function enableAddOn(campaignId: string, addonId: string, bundle: AddOnBundle) {
  return call(
    supabase.rpc("enable_addon", {
      p_campaign_id: campaignId,
      p_addon_id: addonId,
      p_bundle: bundle as unknown as Json,
    }),
  );
}

/**
 * Installs an add-on's mechanics if it was switched on before its module had
 * any (Wild Forms decision 0060). The server does nothing once installed.
 */
export function syncAddOnBundle(
  campaignId: string,
  addonId: string,
  bundle: AddOnBundle,
) {
  return call(
    supabase.rpc("sync_addon_bundle", {
      p_campaign_id: campaignId,
      p_addon_id: addonId,
      p_bundle: bundle as unknown as Json,
    }),
  );
}

/** Switches an add-on off; its mechanics hide and its data stays (R4). */
export function disableAddOn(campaignId: string, addonId: string) {
  return call(
    supabase.rpc("disable_addon", { p_campaign_id: campaignId, p_addon_id: addonId }),
  );
}

export function saveAddOnSettings(
  campaignId: string,
  addonId: string,
  settings: Record<string, unknown>,
) {
  return call(
    supabase
      .from("campaign_addons")
      .update({ settings: settings as Json, updated_at: new Date().toISOString() })
      .eq("campaign_id", campaignId)
      .eq("addon_id", addonId),
  );
}

/** The add-on's campaign data: the DM's alone, by RLS (decision 0064). */
export function saveAddOnCampaignData(
  campaignId: string,
  addonId: string,
  data: unknown,
  version: number,
) {
  return call(
    supabase
      .from("campaign_addons")
      .update({
        data: data as Json,
        data_version: version,
        updated_at: new Date().toISOString(),
      })
      .eq("campaign_id", campaignId)
      .eq("addon_id", addonId),
  );
}

/** Switch lines newer than this user's last look, not their own (decision 0052). */
export async function fetchUnseenAddOnNotices(
  campaignId: string,
  userId: string,
): Promise<AddOnNotice[]> {
  const { data: read } = await supabase
    .from("addon_notice_reads")
    .select("seen_at")
    .eq("campaign_id", campaignId)
    .eq("user_id", userId)
    .maybeSingle<{ seen_at: string }>();
  let query = supabase
    .from("addon_notices")
    .select("id, addon_id, enabled, created_by, created_at")
    .eq("campaign_id", campaignId)
    .neq("created_by", userId)
    .order("created_at");
  if (read) query = query.gt("created_at", read.seen_at);
  const { data } = await query;
  return data ?? [];
}

export function markAddOnNoticesSeen(campaignId: string, userId: string) {
  return call(
    supabase.from("addon_notice_reads").upsert({
      campaign_id: campaignId,
      user_id: userId,
      seen_at: new Date().toISOString(),
    }),
  );
}

export async function fetchCharacterAddOnData(characterId: string, addonId: string) {
  const { data } = await supabase
    .from("character_addon_data")
    .select("data, data_version")
    .eq("character_id", characterId)
    .eq("addon_id", addonId)
    .maybeSingle<{ data: unknown; data_version: number }>();
  return data;
}

/** R7: RLS limits this to the character's owner or the campaign's DM. */
export function saveCharacterAddOnData(
  characterId: string,
  addonId: string,
  data: unknown,
  version: number,
) {
  return call(
    supabase.from("character_addon_data").upsert({
      character_id: characterId,
      addon_id: addonId,
      data: data as Json,
      data_version: version,
      updated_at: new Date().toISOString(),
    }),
  );
}
