import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

/** Names of a campaign's characters by id, loaded while `enabled`. */
export function useCharacterNames(campaignId: string | undefined, enabled: boolean) {
  const [names, setNames] = useState<Record<string, string>>({});
  useEffect(() => {
    if (!campaignId || !enabled) return;
    let live = true;
    void supabase
      .from("characters")
      .select("id, name")
      .eq("campaign_id", campaignId)
      .overrideTypes<{ id: string; name: string }[], { merge: false }>()
      .then(({ data }) => {
        if (live) setNames(Object.fromEntries((data ?? []).map((c) => [c.id, c.name])));
      });
    return () => {
      live = false;
    };
  }, [campaignId, enabled]);
  return names;
}
