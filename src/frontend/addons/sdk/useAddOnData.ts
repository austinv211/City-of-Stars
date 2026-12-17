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
  /** Counts saves, so a read that started before one doesn't undo it. */
  saves: number;
}

const entries = new Map<string, Entry>();

function entryFor(addonId: string, characterId: string): Entry {
  const key = `${addonId}:${characterId}`;
  let e = entries.get(key);
  if (!e) {
    e = { data: undefined, loaded: false, listeners: new Set(), saves: 0 };
    entries.set(key, e);
  }
  return e;
}

function publish(e: Entry, data: unknown) {
  e.data = data;
  e.loaded = true;
  for (const l of e.listeners) l();
}

/** Shows a save to every part at once; a read already in flight then yields. */
function record(e: Entry, data: unknown) {
  e.saves += 1;
  publish(e, data);
}

/**
 * Reads the data afresh, as each part did on mount before the copy was
 * shared; a save made while it was in flight wins.
 */
async function load(e: Entry, addon: Addon, characterId: string) {
  const saves = e.saves;
  const row = await fetchCharacterAddOnData(characterId, addon.id);
  if (e.saves === saves) publish(e, row ? readData(addon, row) : undefined);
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
      e.listeners.add(on);
      return () => {
        e.listeners.delete(on);
      };
    },
    [e],
  );
  const snapshot = useSyncExternalStore(subscribe, () => e.data);
  const loaded = useSyncExternalStore(subscribe, () => e.loaded);

  useEffect(() => {
    void load(e, addon, characterId);
  }, [e, addon, characterId]);

  const save = useCallback(
    async (next: T) => {
      record(e, next);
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
