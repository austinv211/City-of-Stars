import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/core/context/AuthContext";

/**
 * The characters a DM can ask for a roll: the campaign's active characters,
 * leaving out the DM's own, which the DM rolls for at the table.
 */
export function useRollableCharacters(campaignId: string | undefined) {
  const { user } = useAuth();
  const [list, setList] = useState<{ id: string; name: string }[]>([]);
  useEffect(() => {
    if (!campaignId) return;
    let live = true;
    void supabase
      .from("characters")
      .select("id, name, owner_id")
      .eq("campaign_id", campaignId)
      .eq("status", "active")
      .order("name")
      .overrideTypes<
        { id: string; name: string; owner_id: string }[],
        { merge: false }
      >()
      .then(({ data }) => {
        if (!live) return;
        setList(
          (data ?? [])
            .filter((c) => c.owner_id !== user?.id)
            .map(({ id, name }) => ({ id, name })),
        );
      });
    return () => {
      live = false;
    };
  }, [campaignId, user?.id]);
  return list;
}
