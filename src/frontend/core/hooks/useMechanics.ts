import { useCallback, useSyncExternalStore } from "react";
import { supabase } from "@/lib/supabase";
import type {
  Ability,
  AbilityRequest,
  Meter,
  MeterValue,
  Notice,
  Trigger,
} from "@/core/lib/mechanics";

export interface Mechanics {
  meters: Meter[];
  abilities: Ability[];
  /** Only the DM can read triggers; empty for players. */
  triggers: Trigger[];
  values: MeterValue[];
  /** Open requests the signed-in user can see: all for the DM, own for players. */
  requests: AbilityRequest[];
  /** Unseen trigger notices; DM only. */
  notices: Notice[];
}

const EMPTY: Mechanics = {
  meters: [],
  abilities: [],
  triggers: [],
  values: [],
  requests: [],
  notices: [],
};

async function fetchMechanics(campaignId: string): Promise<Mechanics> {
  const [meters, abilities, triggers, requests, notices] = await Promise.all([
    supabase
      .from("campaign_meters")
      .select("*")
      .eq("campaign_id", campaignId)
      .order("position"),
    supabase
      .from("campaign_abilities")
      .select("*")
      .eq("campaign_id", campaignId)
      .order("position"),
    supabase
      .from("mechanic_triggers")
      .select("*")
      .eq("campaign_id", campaignId)
      .order("position")
      .order("created_at"),
    supabase
      .from("ability_requests")
      .select("*")
      .eq("campaign_id", campaignId)
      .eq("status", "open")
      .order("created_at"),
    supabase
      .from("mechanic_notices")
      .select("*")
      .eq("campaign_id", campaignId)
      .eq("seen", false)
      .order("created_at"),
  ]);
  const meterRows = (meters.data ?? []) as Meter[];
  const ids = meterRows.map((m) => m.id);
  const values = ids.length
    ? await supabase.from("meter_values").select("*").in("meter_id", ids)
    : { data: [] };
  return {
    meters: meterRows,
    abilities: (abilities.data ?? []) as Ability[],
    triggers: (triggers.data ?? []) as Trigger[],
    values: (values.data ?? []) as MeterValue[],
    requests: (requests.data ?? []) as AbilityRequest[],
    notices: (notices.data ?? []) as Notice[],
  };
}

const TABLES = [
  "campaign_meters",
  "campaign_abilities",
  "ability_requests",
  "mechanic_notices",
] as const;

/** One campaign's mechanics, loaded once and kept live for every screen part showing them. */
interface Shared {
  data: Mechanics | null;
  listeners: Set<() => void>;
  load: () => void;
  stop: () => void;
}

const shared = new Map<string, Shared>();

/** Starts loading a campaign's mechanics and listening for changes to them. */
function start(campaignId: string): Shared {
  let cancelled = false;
  let latest = 0;
  const entry: Shared = { data: null, listeners: new Set(), load, stop };
  function load() {
    const run = ++latest;
    void fetchMechanics(campaignId).then((data) => {
      // An older load that lands late must not undo a newer one.
      if (cancelled || run !== latest) return;
      entry.data = data;
      for (const listener of entry.listeners) listener();
    });
  }
  // Each campaign's entry has its own channel; the name must be unique.
  let channel = supabase.channel(`mechanics:${campaignId}:${crypto.randomUUID()}`);
  for (const table of TABLES) {
    channel = channel.on(
      "postgres_changes",
      { event: "*", schema: "public", table, filter: `campaign_id=eq.${campaignId}` },
      load,
    );
  }
  // Realtime skips rows RLS now hides, so a meter or ability turned off
  // would linger on players' screens; the campaign row's bump says to reload.
  channel = channel.on(
    "postgres_changes",
    { event: "UPDATE", schema: "public", table: "campaigns", filter: `id=eq.${campaignId}` },
    load,
  );
  // Values carry no campaign id; RLS limits them to meters this user can see.
  channel = channel.on(
    "postgres_changes",
    { event: "*", schema: "public", table: "meter_values" },
    load,
  );
  channel.subscribe();
  function stop() {
    cancelled = true;
    void supabase.removeChannel(channel);
  }
  load();
  return entry;
}

function subscribe(campaignId: string, listener: () => void) {
  let entry = shared.get(campaignId);
  if (!entry) {
    entry = start(campaignId);
    shared.set(campaignId, entry);
  }
  const own = entry;
  own.listeners.add(listener);
  return () => {
    own.listeners.delete(listener);
    if (own.listeners.size === 0) {
      own.stop();
      shared.delete(campaignId);
    }
  };
}

/** With no campaign there is nothing to listen to, or to stop. */
const nothingToStop = () => undefined;

/**
 * A campaign's meters, abilities, values and open requests, kept live
 * (R6): a change by the DM shows on every player's screen without a reload.
 * Every part of the screen showing the same campaign shares one load and
 * one channel, however many badges and portraits ask.
 */
export function useMechanics(campaignId: string | undefined) {
  const listen = useCallback(
    (listener: () => void) => (campaignId ? subscribe(campaignId, listener) : nothingToStop),
    [campaignId],
  );
  const data = useSyncExternalStore(listen, () =>
    campaignId ? (shared.get(campaignId)?.data ?? null) : null,
  );
  return {
    ...(data ?? EMPTY),
    loading: !!campaignId && !data,
    reload: () => {
      if (campaignId) shared.get(campaignId)?.load();
    },
  };
}

/** A meter's current value for a character (or the party), or its start value. */
export function meterValue(
  values: MeterValue[],
  meter: Meter,
  characterId: string | null,
): MeterValue | { value: number; notes: null } {
  const key = meter.scope === "party" ? null : characterId;
  return (
    values.find((v) => v.meter_id === meter.id && v.character_id === key) ?? {
      value: meter.start_value,
      notes: null,
    }
  );
}
