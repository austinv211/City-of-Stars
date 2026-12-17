import { useCallback, useSyncExternalStore } from "react";
import { supabase } from "@/lib/supabase";
import type { RollRequest, RollTarget } from "@/core/lib/rollRequests";

/** A target with its character's name and owner, fetched in the same query. */
export interface NamedRollTarget extends RollTarget {
  characterName: string | null;
  characterOwner: string | null;
}

/** An open request with its DC (when this user may see it) and its targets. */
export interface OpenRollRequest extends RollRequest {
  dc: number | null;
  targets: NamedRollTarget[];
}

/**
 * The targets this user answers: their own characters' (decision 0093). For a
 * player RLS already returns only those; the DM reads everyone's.
 */
export function ownTargets(
  requests: readonly OpenRollRequest[],
  userId: string | undefined,
) {
  return requests.flatMap((r) =>
    r.targets
      .filter((t) => userId && t.characterOwner === userId)
      .map((t) => ({ r, t })),
  );
}

type TargetRow = RollTarget & {
  characters: { name: string; owner_id: string | null } | null;
};

async function fetchOpen(campaignId: string): Promise<OpenRollRequest[]> {
  const { data } = await supabase
    .from("roll_requests")
    .select(
      "*, roll_request_dcs(dc), roll_request_targets(*, characters(name, owner_id))",
    )
    .eq("campaign_id", campaignId)
    .eq("status", "open")
    .order("created_at")
    .overrideTypes<
      (RollRequest & {
        roll_request_dcs: { dc: number } | null;
        roll_request_targets: TargetRow[];
      })[],
      { merge: false }
    >();
  return (data ?? []).map(({ roll_request_dcs, roll_request_targets, ...r }) => ({
    ...r,
    dc: roll_request_dcs?.dc ?? null,
    targets: roll_request_targets.map(({ characters, ...t }) => ({
      ...t,
      characterName: characters?.name ?? null,
      characterOwner: characters?.owner_id ?? null,
    })),
  }));
}

interface Feed {
  requests: OpenRollRequest[];
  listeners: Set<() => void>;
  stop: () => void;
}

const EMPTY: OpenRollRequest[] = [];

/**
 * One fetch and one realtime channel per campaign, shared by every
 * component that asks (the badge renders in three navs, plus the banner
 * and the sheet), and closed when the last one unmounts.
 */
const feeds = new Map<string, Feed>();

function openFeed(campaignId: string): Feed {
  const feed: Feed = { requests: EMPTY, listeners: new Set(), stop: () => undefined };
  let live = true;
  const load = () =>
    void fetchOpen(campaignId).then((requests) => {
      if (!live) return;
      feed.requests = requests;
      for (const notify of feed.listeners) notify();
    });
  let channel = supabase.channel(`rolls:${campaignId}:${crypto.randomUUID()}`);
  for (const table of ["roll_requests", "roll_request_targets"]) {
    channel = channel.on(
      "postgres_changes",
      { event: "*", schema: "public", table, filter: `campaign_id=eq.${campaignId}` },
      load,
    );
  }
  channel.subscribe();
  load();
  feed.stop = () => {
    live = false;
    void supabase.removeChannel(channel);
  };
  return feed;
}

function subscribe(campaignId: string, notify: () => void): () => void {
  let feed = feeds.get(campaignId);
  if (!feed) {
    feed = openFeed(campaignId);
    feeds.set(campaignId, feed);
  }
  const mine = feed;
  mine.listeners.add(notify);
  return () => {
    mine.listeners.delete(notify);
    if (mine.listeners.size > 0) return;
    mine.stop();
    feeds.delete(campaignId);
  };
}

/**
 * A campaign's open roll requests, live (R21, R23). RLS decides what each
 * user gets: the DM sees every target and DC; a player sees only requests
 * for their own characters, and a DC only when it's shown.
 */
export function useRollRequests(campaignId: string | undefined): OpenRollRequest[] {
  const listen = useCallback(
    (notify: () => void) =>
      campaignId ? subscribe(campaignId, notify) : () => undefined,
    [campaignId],
  );
  return useSyncExternalStore(listen, () =>
    campaignId ? (feeds.get(campaignId)?.requests ?? EMPTY) : EMPTY,
  );
}
