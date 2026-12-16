import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import type { Json } from "@/types/database";
import type { NewCampaign } from "../components/NewCampaignDialog";

export interface DmCampaign {
  id: string;
  name: string;
  description: string | null;
  created_at: string;
  current_session: number;
  created_by: string;
}

async function fetchDmCampaigns(userId: string): Promise<DmCampaign[]> {
  const { data } = await supabase
    .from("campaign_members")
    .select("campaigns(id, name, description, created_at, current_session, created_by)")
    .eq("user_id", userId)
    .eq("role", "dm")
    .order("campaigns(created_at)", { ascending: false })
    .overrideTypes<{ campaigns: DmCampaign | null }[], { merge: false }>();
  return (data ?? []).flatMap((row) => (row.campaigns ? [row.campaigns] : []));
}

/** The campaigns a user runs, and making and deleting them. */
export function useDmCampaigns(userId: string | undefined) {
  const [state, setState] = useState<{ userId?: string; campaigns: DmCampaign[] }>({
    campaigns: [],
  });

  const reload = useCallback(async () => {
    if (!userId) return;
    setState({ userId, campaigns: await fetchDmCampaigns(userId) });
  }, [userId]);

  useEffect(() => {
    if (!userId) return;
    let live = true;
    void fetchDmCampaigns(userId).then((campaigns) => {
      if (live) setState({ userId, campaigns });
    });
    return () => {
      live = false;
    };
  }, [userId]);

  /** One insert, so the campaign never exists without its money (R17). */
  async function create(c: NewCampaign): Promise<string> {
    if (!userId) throw new Error("Not signed in");
    const { data, error } = await supabase
      .from("campaigns")
      .insert({
        name: c.name,
        description: c.description,
        icon: c.icon,
        currency: c.currency as unknown as Json,
        created_by: userId,
      })
      .select("id")
      .single<{ id: string }>();
    if (error) throw error;
    await reload();
    return data.id;
  }

  async function remove(id: string): Promise<void> {
    await supabase.from("campaigns").delete().eq("id", id);
    await reload();
  }

  return {
    campaigns: state.campaigns,
    loading: !!userId && state.userId !== userId,
    create,
    remove,
  };
}
