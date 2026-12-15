import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import type { CampaignLogEntry } from "../components/CampaignLog";

/**
 * The campaign's party meter log (R9), DM only by RLS. Reloads whenever
 * `values` changes, since every logged change also changes a value.
 */
export function useCampaignLog(campaignId: string, values: unknown) {
  const [entries, setEntries] = useState<CampaignLogEntry[]>([]);
  useEffect(() => {
    let live = true;
    void supabase
      .from("campaign_log")
      .select("id, meter_name, old_value, new_value, cause, changed_at")
      .eq("campaign_id", campaignId)
      .order("changed_at", { ascending: false })
      .limit(50)
      .overrideTypes<CampaignLogEntry[], { merge: false }>()
      .then(({ data }) => {
        if (live) setEntries(data ?? []);
      });
    return () => {
      live = false;
    };
  }, [campaignId, values]);
  return entries;
}
