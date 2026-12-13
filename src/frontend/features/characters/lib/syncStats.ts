import type { BuiltCharacter } from "@/lib/ruleset/engine";
import type { CharacterHoldings, SyncPlan } from "./buildSync";

export type StatColumn =
  | "darkvision"
  | "blindsight"
  | "tremorsense"
  | "truesight"
  | "speed"
  | "climb_speed"
  | "swim_speed"
  | "fly_speed";

/** The holdings field each stat column is read into. */
export const STAT_HOLDINGS: Record<StatColumn, keyof CharacterHoldings> = {
  darkvision: "darkvision",
  blindsight: "blindsight",
  tremorsense: "tremorsense",
  truesight: "truesight",
  speed: "speed",
  climb_speed: "climb",
  swim_speed: "swim",
  fly_speed: "fly",
};

/** Senses and speeds only ever rise: a higher value already there wins. */
export function planStats(
  built: BuiltCharacter,
  holdings: CharacterHoldings,
): SyncPlan["stats"] {
  const stats: SyncPlan["stats"] = {};
  const raise = (
    column: StatColumn,
    current: number | null,
    next: number | undefined,
  ) => {
    if (next && next > (current ?? 0)) stats[column] = next;
  };
  raise("darkvision", holdings.darkvision, built.senses.darkvision);
  raise("blindsight", holdings.blindsight, built.senses.blindsight);
  raise("tremorsense", holdings.tremorsense, built.senses.tremorsense);
  raise("truesight", holdings.truesight, built.senses.truesight);
  raise("speed", holdings.speed, built.speed);
  raise("climb_speed", holdings.climb, built.speeds.climb);
  raise("swim_speed", holdings.swim, built.speeds.swim);
  raise("fly_speed", holdings.fly, built.speeds.fly);
  return stats;
}

/**
 * The build's size when the sheet holds another. A species with two sizes
 * gives none until the player picks (decision 0016: picks can change).
 */
export function planSize(
  built: BuiltCharacter,
  holdings: CharacterHoldings,
): string | null {
  return built.size && built.size !== holdings.size ? built.size : null;
}
