import { supabase } from "@/lib/supabase";
import { appliesTo } from "@/core/lib/mechanics";

/** One of an add-on's character meters as a character has it. */
export interface CharacterMeter {
  id: string;
  value: number;
  /** The meter is on and applies to this character (decision 0077). */
  applies: boolean;
}

interface MeterRow {
  id: string;
  addon_key: string | null;
  start_value: number;
  enabled: boolean;
  all_characters: boolean;
  character_ids: string[];
}

/**
 * A character's values of an add-on's meters, by bundle key, read once
 * outside React: for a hook such as onTurnStartDM.
 */
export async function readAddOnMeters(
  campaignId: string,
  addonId: string,
  characterId: string,
): Promise<Partial<Record<string, CharacterMeter>>> {
  const { data: meters } = await supabase
    .from("campaign_meters")
    .select("id, addon_key, start_value, enabled, all_characters, character_ids")
    .eq("campaign_id", campaignId)
    .eq("addon_id", addonId)
    .eq("scope", "character")
    .overrideTypes<MeterRow[], { merge: false }>();
  const rows = meters ?? [];
  if (rows.length === 0) return {};
  const { data: values } = await supabase
    .from("meter_values")
    .select("meter_id, value")
    .eq("character_id", characterId)
    .in(
      "meter_id",
      rows.map((m) => m.id),
    )
    .overrideTypes<{ meter_id: string; value: number }[], { merge: false }>();
  const stored = new Map((values ?? []).map((v) => [v.meter_id, v.value]));
  return Object.fromEntries(
    rows
      .filter((m) => m.addon_key)
      .map((m) => [
        m.addon_key ?? "",
        {
          id: m.id,
          value: stored.get(m.id) ?? m.start_value,
          applies: m.enabled && appliesTo(m, characterId),
        },
      ]),
  );
}
