import type { Tables } from "@/types/database";

export type Meter = Tables<"campaign_meters">;
export type Ability = Tables<"campaign_abilities">;
export type Trigger = Tables<"mechanic_triggers">;
export type MeterValue = Tables<"meter_values">;
export type AbilityRequest = Tables<"ability_requests">;
export type Notice = Tables<"mechanic_notices">;

export type MeterColor =
  "indigo" | "rose" | "copper" | "gold" | "moss" | "teal" | "steel" | "slate";
export type TriggerEvent =
  "ability_used" | "meter_reaches" | "short_rest" | "long_rest" | "encounter_ended";
/** A trigger that fires only for a character in a given state. */
export type TriggerCondition = "wild_shape";
export type TriggerEffect = "add" | "subtract" | "reset_min" | "reset_max" | "notify";
export type TriggerTarget = "same" | "party" | "all";
export type Who = "dm" | "approval" | "player";
export type Slot = "action" | "bonus" | "reaction" | "free";

/**
 * What a transforming ability asks the database to apply (decision 0060).
 * A Polymorph also gives its Beast's HP and may name a target (0069).
 */
/** What a transforming ability takes (0060, 0069), or a healing one's amount (0078). */
export type AbilityDetails =
  | {
      transformation: { kind: "ultimate" | "polymorph"; form: string; hp?: number };
      target?: string;
    }
  | { heal: number }
  // Effects the database checks and sums up for the DM (decision 0083).
  | { participant: string; size?: string }
  | { name: string; size: string }
  | { feed: string };

/** The form a transforming ability's request asks for, and for whom. */
export function requestedForm(
  details: unknown,
): { kind: string; form: string; hp?: number; target?: string } | null {
  const d = details as { transformation?: unknown; target?: unknown } | null;
  const t = d?.transformation as { kind?: unknown; form?: unknown; hp?: unknown } | undefined;
  if (typeof t?.kind !== "string" || typeof t.form !== "string") return null;
  return {
    kind: t.kind,
    form: t.form,
    ...(typeof t.hp === "number" ? { hp: t.hp } : {}),
    ...(typeof d?.target === "string" ? { target: d.target } : {}),
  };
}

export const SLOT_LABELS: Record<Slot, string> = {
  action: "Action",
  bonus: "Bonus action",
  reaction: "Reaction",
  free: "Free",
};

/**
 * Whether a meter or ability applies to the character: to everyone, or to
 * the characters chosen for it (decision 0077).
 */
export function appliesTo(
  row: { all_characters: boolean; character_ids: readonly string[] },
  characterId: string,
): boolean {
  return row.all_characters || row.character_ids.includes(characterId);
}
