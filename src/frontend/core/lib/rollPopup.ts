import { useSyncExternalStore } from "react";

/**
 * Which waiting roll the player asked to answer, from the badge or the
 * banner (decision 0091). The pop-up in the app shell listens; anything
 * else just asks.
 */
let asked: { targetId: string; at: number } | null = null;
const listeners = new Set<() => void>();

export function openRollRequest(targetId: string) {
  asked = { targetId, at: Date.now() };
  for (const l of listeners) l();
}

export function useAskedRollRequest() {
  return useSyncExternalStore(
    (on) => {
      listeners.add(on);
      return () => listeners.delete(on);
    },
    () => asked,
  );
}
