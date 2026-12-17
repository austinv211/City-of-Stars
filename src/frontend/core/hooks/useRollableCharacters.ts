import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

/**
 * The characters a DM can ask for a roll: the campaign's active characters,
 * the DM's own included, which they answer in the pop-up (decision 0093).
 */
export function useRollableCharacters(campaignId: string | undefined) {
  const [list, setList] = useState<{ id: string; name: string }[]>([]);
  useEffect(() => {
    if (!campaignId) return;
    let live = true;
    void supabase
      .from("characters")
      .select("id, name")
      .eq("campaign_id", campaignId)
      .eq("status", "active")
      .order("name")
      .overrideTypes<{ id: string; name: string }[], { merge: false }>()
      .then(({ data }) => {
        if (!live) return;
        setList(data ?? []);
      });
    return () => {
      live = false;
    };
  }, [campaignId]);
  return list;
}
