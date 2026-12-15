import { useEffect, useState } from "react";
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

/**
 * A campaign's meters, abilities, values and open requests, kept live
 * (R6): a change by the DM shows on every player's screen without a reload.
 */
export function useMechanics(campaignId: string | undefined) {
  const [state, setState] = useState<{ campaignId?: string; data: Mechanics }>({
    data: EMPTY,
  });
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!campaignId) return;
    let cancelled = false;
    const load = () =>
      void fetchMechanics(campaignId).then((data) => {
        if (!cancelled) setState({ campaignId, data });
      });
    load();
    // Several screens watch the same campaign at once; each needs its own channel.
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
    return () => {
      cancelled = true;
      void supabase.removeChannel(channel);
    };
  }, [campaignId, tick]);

  const data = state.campaignId === campaignId ? state.data : EMPTY;
  return {
    ...data,
    loading: !!campaignId && state.campaignId !== campaignId,
    reload: () => setTick((t) => t + 1),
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
