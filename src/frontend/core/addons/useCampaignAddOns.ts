import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { fetchCampaignAddOns, type CampaignAddOnRow } from "@/core/lib/addonsApi";
import { isSupported } from "./addons";
import type { AddOn, AddOnEntry } from "./contract";

/** One load per add-on per session; modules are lazy (plan constraint). */
const loaded = new Map<string, Promise<AddOn | null>>();

function loadModule(entry: AddOnEntry): Promise<AddOn | null> {
  const id = entry.listing.id;
  let promise = loaded.get(id);
  if (!promise) {
    promise = entry.load
      ? entry.load().then(
          (m) => m.default,
          (error: unknown) => {
            console.warn(`Add-on ${id} failed to load`, error);
            return null;
          },
        )
      : Promise.resolve(null);
    loaded.set(id, promise);
  }
  return promise;
}

export interface CampaignAddOns {
  rows: CampaignAddOnRow[];
  /** Loaded, supported modules of the add-ons switched on. */
  modules: AddOn[];
  /** Switched on, but this app can't run them (R9). */
  paused: string[];
  loading: boolean;
  reload: () => void;
}

function useAddOnRows(campaignId: string | undefined) {
  const [state, setState] = useState<{ campaignId?: string; rows: CampaignAddOnRow[] }>(
    {
      rows: [],
    },
  );
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!campaignId) return;
    let cancelled = false;
    const load = () =>
      void fetchCampaignAddOns(campaignId).then((rows) => {
        if (!cancelled) setState({ campaignId, rows });
      });
    load();
    const channel = supabase
      .channel(`addons:${campaignId}:${crypto.randomUUID()}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "campaign_addons",
          filter: `campaign_id=eq.${campaignId}`,
        },
        load,
      )
      .subscribe();
    return () => {
      cancelled = true;
      void supabase.removeChannel(channel);
    };
  }, [campaignId, tick]);

  const current = state.campaignId === campaignId;
  return {
    rows: current ? state.rows : [],
    loading: !!campaignId && !current,
    reload: () => setTick((t) => t + 1),
  };
}

/** A campaign's add-ons: which are on, their loaded modules, which are paused. */
export function useCampaignAddOns(
  campaignId: string | undefined,
  registry: AddOnEntry[],
): CampaignAddOns {
  const { rows, loading, reload } = useAddOnRows(campaignId);
  const [mods, setMods] = useState<{ key: string; modules: AddOn[]; paused: string[] }>(
    {
      key: "",
      modules: [],
      paused: [],
    },
  );
  const onIds = rows.filter((r) => r.enabled).map((r) => r.addon_id);
  const key = onIds.join(",");

  useEffect(() => {
    let cancelled = false;
    const entries = key
      .split(",")
      .flatMap((id) => registry.filter((e) => e.listing.id === id && e.load));
    void Promise.all(entries.map(loadModule)).then((list) => {
      if (cancelled) return;
      const modules: AddOn[] = [];
      const paused: string[] = [];
      list.forEach((m, i) => {
        if (m && isSupported(m)) modules.push(m);
        else paused.push(entries[i].listing.id);
      });
      setMods({ key, modules, paused });
    });
    return () => {
      cancelled = true;
    };
  }, [key, registry]);

  const ready = mods.key === key;
  return {
    rows,
    modules: ready ? mods.modules : [],
    paused: ready ? mods.paused : [],
    loading: loading || !ready,
    reload,
  };
}
