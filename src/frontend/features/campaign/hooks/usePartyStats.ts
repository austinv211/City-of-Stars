import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import type { Json } from "@/types/database";

/** Combat totals keyed by stat; a stat not yet counted is missing. */
export type CombatTotals = Partial<Record<string, number>>;

async function fetchTotals(campaignId: string): Promise<CombatTotals> {
  const { data, error } = await supabase
    .from("party_stats")
    .select("stats")
    .eq("campaign_id", campaignId)
    .maybeSingle<{ stats: Json }>();
  if (error) console.error("[party stats] load failed:", error.message);
  return (data?.stats ?? {}) as CombatTotals;
}

/** The campaign's combat totals, kept live as encounters add to them. */
export function usePartyStats(campaignId: string | undefined) {
  const [state, setState] = useState<{ campaignId?: string; totals: CombatTotals }>({
    totals: {},
  });

  useEffect(() => {
    if (!campaignId) return;
    let cancelled = false;
    const load = () =>
      void fetchTotals(campaignId).then((totals) => {
        if (!cancelled) setState({ campaignId, totals });
      });
    load();
    const channel = supabase
      .channel(`party_stats:${campaignId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "party_stats",
          filter: `campaign_id=eq.${campaignId}`,
        },
        load,
      )
      .subscribe();
    return () => {
      cancelled = true;
      void supabase.removeChannel(channel);
    };
  }, [campaignId]);

  return {
    totals: state.campaignId === campaignId ? state.totals : {},
    loading: !!campaignId && state.campaignId !== campaignId,
  };
}
