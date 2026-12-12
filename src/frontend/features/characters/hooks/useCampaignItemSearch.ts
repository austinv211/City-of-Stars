import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

export interface CampaignItem {
  id: string;
  item_name: string;
  description: string | null;
  weight: number | null;
}

/** Items others in the campaign have added, matching `query` (debounced). */
export function useCampaignItemSearch(campaignId: string | undefined, query: string) {
  const [found, setFound] = useState<{ query: string; items: CampaignItem[] }>({
    query: "",
    items: [],
  });
  const q = query.trim();

  useEffect(() => {
    if (!campaignId || !q) return;
    let live = true;
    const timer = setTimeout(() => {
      void supabase
        .from("campaign_items")
        .select("id, item_name, description, weight")
        .eq("campaign_id", campaignId)
        .ilike("item_name", `%${q}%`)
        .limit(10)
        .then(({ data }) => {
          if (live) setFound({ query: q, items: data ?? [] });
        });
    }, 300);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [campaignId, q]);

  // Results for an older query are dropped rather than cleared in the effect.
  const current = q !== "" && found.query === q;
  return {
    items: current ? found.items : [],
    searching: q !== "" && !current && !!campaignId,
  };
}
