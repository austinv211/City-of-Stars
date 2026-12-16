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

/** What a transforming ability asks the database to apply (decision 0060). */
export interface AbilityDetails {
  transformation: { kind: "ultimate" | "polymorph"; form: string };
}

/** The form a transforming ability's request asks for (decision 0060). */
export function requestedForm(details: unknown): { kind: string; form: string } | null {
  const t = (details as { transformation?: unknown } | null)?.transformation as
    { kind?: unknown; form?: unknown } | undefined;
  return typeof t?.kind === "string" && typeof t.form === "string"
    ? { kind: t.kind, form: t.form }
    : null;
}

export const SLOT_LABELS: Record<Slot, string> = {
  action: "Action",
  bonus: "Bonus action",
  reaction: "Reaction",
  free: "Free",
};
