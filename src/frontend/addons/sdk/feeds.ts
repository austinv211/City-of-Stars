import { useEffect, useId, useState } from "react";
import { REALTIME_SUBSCRIBE_STATES } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import type { Database } from "@/types/database";

/**
 * Crimson Thirst's feeds (decision 0083): read live, and moved on by the
 * database's functions. Only the database writes them.
 */
export type VampireFeed = Database["public"]["Tables"]["vampire_feeds"]["Row"];

/** A combatant in the campaign's running fight, as a victim picker shows it. */
export interface Combatant {
  id: string;
  /** The name players see: the DM's nickname for it, if any. */
  name: string;
  size: string | null;
  hpCurrent: number;
  characterId: string | null;
}

/** A campaign's feeds, newest first, kept up to date; `loaded` once read. */
export function useFeeds(campaignId: string): {
  feeds: VampireFeed[];
  loaded: boolean;
} {
  const [state, setState] = useState<{ feeds: VampireFeed[]; loaded: boolean }>({
    feeds: [],
    loaded: false,
  });
  // One channel per caller: two screens may watch the same campaign.
  const instance = useId();

  useEffect(() => {
    let live = true;
    async function load() {
      const { data } = await supabase
        .from("vampire_feeds")
        .select("*")
        .eq("campaign_id", campaignId)
        .order("created_at", { ascending: false })
        .limit(50)
        .overrideTypes<VampireFeed[], { merge: false }>();
      if (live) setState({ feeds: data ?? [], loaded: true });
    }
    const channel = supabase
      .channel(`vampire_feeds:${campaignId}:${instance}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "vampire_feeds",
          filter: `campaign_id=eq.${campaignId}`,
        },
        () => void load(),
      )
      // Loading once joined also covers a change made before the join.
      .subscribe((status) => {
        if (status === REALTIME_SUBSCRIBE_STATES.SUBSCRIBED) void load();
      });
    return () => {
      live = false;
      void supabase.removeChannel(channel);
    };
  }, [campaignId, instance]);

  return state;
}

async function call(fn: "feed_deep" | "feed_stop", feedId: string) {
  const { error } = await supabase.rpc(fn, { p_feed_id: feedId });
  if (error) throw error;
}

/** Drinks deep: the rest of the size's limit; the victim drops to 0 HP. */
export const feedDeep = (feedId: string) => call("feed_deep", feedId);

/** Stops after the light feed; refused while frenzied. */
export const feedStop = (feedId: string) => call("feed_stop", feedId);

/** The DM says whether a victim given blood died (and rose) or lived. */
export async function feedBloodOutcome(feedId: string, died: boolean) {
  const { error } = await supabase.rpc("feed_blood_outcome", {
    p_feed_id: feedId,
    p_died: died,
  });
  if (error) throw error;
}

type CombatantRow = Pick<
  Database["public"]["Tables"]["encounter_participants"]["Row"],
  "id" | "name" | "nickname" | "size" | "hp_current" | "character_id"
>;

/** The campaign's running fight and its combatants. */
export interface Fight {
  id: string;
  combatants: Combatant[];
}

/**
 * The campaign's running fight, read once, or null when none is running.
 * The DM sees true names; players see nicknames.
 */
export async function readFight(
  campaignId: string,
  isDM: boolean,
): Promise<Fight | null> {
  const { data: fight } = await supabase
    .from("encounters")
    .select("id")
    .eq("campaign_id", campaignId)
    .eq("status", "active")
    .eq("is_template", false)
    .limit(1)
    .maybeSingle<{ id: string }>();
  if (!fight) return null;
  const { data } = await supabase
    .from("encounter_participants")
    .select("id, name, nickname, size, hp_current, character_id")
    .eq("encounter_id", fight.id)
    .order("initiative_order", { ascending: true })
    .overrideTypes<CombatantRow[], { merge: false }>();
  const combatants = (data ?? []).map((p) => ({
    id: p.id,
    name: isDM ? p.name : (p.nickname ?? p.name),
    size: p.size,
    hpCurrent: p.hp_current,
    characterId: p.character_id,
  }));
  return { id: fight.id, combatants };
}
