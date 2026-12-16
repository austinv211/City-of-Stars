import { useCallback, useEffect, useState } from "react";
import { fetchCharacterAddOnData, saveCharacterAddOnData } from "@/core/lib/addonsApi";
import { readData } from "@/core/addons/addons";
import type { AddOn } from "@/core/addons/contract";

/**
 * A character's data for one add-on, migrated to the add-on's version on
 * read (R8). Saving is limited by RLS to the owner or the DM (R7).
 */
export function useCharacterAddOnData<T>(
  addon: Pick<AddOn, "id" | "version" | "migrate">,
  characterId: string,
  fallback: T,
) {
  const [data, setData] = useState<T>(fallback);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void fetchCharacterAddOnData(characterId, addon.id).then((row) => {
      if (cancelled) return;
      setData(row ? (readData(addon, row) as T) : fallback);
      setLoaded(true);
    });
    return () => {
      cancelled = true;
    };
    // fallback is a default, not an input to refetch on
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [addon, characterId]);

  const save = useCallback(
    async (next: T) => {
      setData(next);
      await saveCharacterAddOnData(characterId, addon.id, next, addon.version);
    },
    [addon, characterId],
  );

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
