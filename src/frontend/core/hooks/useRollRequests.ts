import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import type { RollRequest, RollTarget } from "@/core/lib/rollRequests";

/** An open request with its DC (when this user may see it) and its targets. */
export interface OpenRollRequest extends RollRequest {
  dc: number | null;
  targets: RollTarget[];
}

async function fetchOpen(campaignId: string): Promise<OpenRollRequest[]> {
  const { data } = await supabase
    .from("roll_requests")
    .select("*, roll_request_dcs(dc), roll_request_targets(*)")
    .eq("campaign_id", campaignId)
    .eq("status", "open")
    .order("created_at")
    .overrideTypes<
      (RollRequest & {
        roll_request_dcs: { dc: number } | null;
        roll_request_targets: RollTarget[];
      })[],
      { merge: false }
    >();
  return (data ?? []).map(({ roll_request_dcs, roll_request_targets, ...r }) => ({
    ...r,
    dc: roll_request_dcs?.dc ?? null,
    targets: roll_request_targets,
  }));
}

/**
 * A campaign's open roll requests, live (R21, R23). RLS decides what each
 * user gets: the DM sees every target and DC; a player sees only requests
 * for their own characters, and a DC only when it's shown.
 */
export function useRollRequests(campaignId: string | undefined) {
  const [state, setState] = useState<{
    campaignId?: string;
    requests: OpenRollRequest[];
  }>({
    requests: [],
  });

  useEffect(() => {
    if (!campaignId) return;
    let cancelled = false;
    const load = () =>
      void fetchOpen(campaignId).then((requests) => {
        if (!cancelled) setState({ campaignId, requests });
      });
    load();
    let channel = supabase.channel(`rolls:${campaignId}:${crypto.randomUUID()}`);
    for (const table of ["roll_requests", "roll_request_targets"]) {
      channel = channel.on(
        "postgres_changes",
        { event: "*", schema: "public", table, filter: `campaign_id=eq.${campaignId}` },
        load,
      );
    }
    channel.subscribe();
    return () => {
      cancelled = true;
      void supabase.removeChannel(channel);
    };
  }, [campaignId]);

  return state.campaignId === campaignId ? state.requests : [];
}
