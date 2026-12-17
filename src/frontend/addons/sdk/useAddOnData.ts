import { useCallback, useEffect, useSyncExternalStore } from "react";
import { fetchCharacterAddOnData, saveCharacterAddOnData } from "@/core/lib/addonsApi";
import { readData } from "@/core/addons/addons";
import type { AddOn } from "@/core/addons/contract";

type Addon = Pick<AddOn, "id" | "version" | "migrate">;

/** One character's data for one add-on, shared by every part that reads it. */
interface Entry {
  data: unknown;
  loaded: boolean;
  listeners: Set<() => void>;
  loading: Promise<void> | null;
}

const entries = new Map<string, Entry>();

function entryFor(addonId: string, characterId: string): Entry {
  const key = `${addonId}:${characterId}`;
  let e = entries.get(key);
  if (!e) {
    e = { data: undefined, loaded: false, listeners: new Set(), loading: null };
    entries.set(key, e);
  }
  return e;
}

function publish(e: Entry, data: unknown) {
  e.data = data;
  e.loaded = true;
  for (const l of e.listeners) l();
}

/** Reads the data once, however many parts ask at the same time. */
function load(e: Entry, addon: Addon, characterId: string) {
  if (e.loaded || e.loading) return;
  e.loading = fetchCharacterAddOnData(characterId, addon.id).then((row) => {
    e.loading = null;
    publish(e, row ? readData(addon, row) : undefined);
  });
}

/**
 * A character's data for one add-on, migrated to the add-on's version on
 * read (R8). Saving is limited by RLS to the owner or the DM (R7).
 *
 * Every component reading the same add-on and character shares one copy
 * (decision 0086), so a part at the top of the sheet and one at the bottom
 * see each other's saves and never save over them with a stale copy.
 */
export function useCharacterAddOnData<T>(addon: Addon, characterId: string, fallback: T) {
  const e = entryFor(addon.id, characterId);
  const subscribe = useCallback(
    (on: () => void) => {
      // Strict mode unsubscribes then subscribes again: put the entry back.
      entries.set(`${addon.id}:${characterId}`, e);
      e.listeners.add(on);
      return () => {
        e.listeners.delete(on);
        // The last reader gone: forget it, so the next visit reads it fresh.
        if (e.listeners.size === 0) entries.delete(`${addon.id}:${characterId}`);
      };
    },
    [e, addon.id, characterId],
  );
  const snapshot = useSyncExternalStore(subscribe, () => e.data);
  const loaded = useSyncExternalStore(subscribe, () => e.loaded);

  useEffect(() => {
    load(e, addon, characterId);
  }, [e, addon, characterId]);

  const save = useCallback(
    async (next: T) => {
      publish(e, next);
      await saveCharacterAddOnData(characterId, addon.id, next, addon.version);
    },
    [e, addon, characterId],
  );

  const data = (snapshot ?? fallback) as T;
  return { data, loaded, save };
}

/** The same data read once, outside React: for a hook such as onRest. */
export async function readCharacterAddOnData<T>(
  addon: Pick<AddOn, "id" | "version" | "migrate">,
  characterId: string,
  fallback: T,
): Promise<T> {
  const row = await fetchCharacterAddOnData(characterId, addon.id);
  return row ? (readData(addon, row) as T) : fallback;
}
