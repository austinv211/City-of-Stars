import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import type { Encounter } from "@/features/encounter/types/encounter.types";

async function fetchEncounters(campaignId: string) {
  const { data } = await supabase
    .from("encounters")
    .select("*")
    .eq("campaign_id", campaignId)
    .order("created_at", { ascending: false });
  return (data ?? []) as Encounter[];
}

/** The campaign's encounters and templates, newest first, live. */
export function useCampaignEncounters(campaignId: string | undefined) {
  const [encounters, setEncounters] = useState<Encounter[]>([]);
  const [loadedFor, setLoadedFor] = useState<string | null>(null);
  // With no campaign there's nothing to load or wait for.
  const loading = !!campaignId && loadedFor !== campaignId;

  const reload = useCallback(async () => {
    if (!campaignId) return;
    setEncounters(await fetchEncounters(campaignId));
    setLoadedFor(campaignId);
  }, [campaignId]);

  useEffect(() => {
    if (!campaignId) return;
    const show = (list: Encounter[]) => {
      setEncounters(list);
      setLoadedFor(campaignId);
    };
    void fetchEncounters(campaignId).then(show);
    const ch = supabase
      .channel(`encounters_dm:${campaignId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "encounters",
          filter: `campaign_id=eq.${campaignId}`,
        },
        () => void fetchEncounters(campaignId).then(show),
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(ch);
    };
  }, [campaignId]);

  return { encounters, setEncounters, loading, reload };
}
