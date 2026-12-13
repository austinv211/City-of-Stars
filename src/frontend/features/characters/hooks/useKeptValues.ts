import { useMemo, useState } from "react";
import type { ListRemoval } from "../lib/changePlan";

/**
 * List values the player chose to keep when a changed pick would take them
 * off (decision 0022), with what they were so the preview can still show them.
 */
export function useKeptValues() {
  const [kept, setKept] = useState<ReadonlyMap<string, ListRemoval>>(new Map());
  const keys = useMemo(() => new Set(kept.keys()), [kept]);
  return {
    keys,
    kept: [...kept.values()],
    toggle: (r: ListRemoval) =>
      setKept((m) => {
        const next = new Map(m);
        if (next.has(r.key)) next.delete(r.key);
        else next.set(r.key, r);
        return next;
      }),
    clear: () => setKept(new Map()),
  };
}
