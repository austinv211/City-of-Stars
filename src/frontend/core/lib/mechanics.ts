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
  "ability_used" | "meter_reaches" | "short_rest" | "long_rest";
export type TriggerEffect = "add" | "subtract" | "reset_min" | "reset_max" | "notify";
export type TriggerTarget = "same" | "party" | "all";
export type Who = "dm" | "approval" | "player";
export type Slot = "action" | "bonus" | "reaction" | "free";

export const SLOT_LABELS: Record<Slot, string> = {
  action: "Action",
  bonus: "Bonus action",
  reaction: "Reaction",
  free: "Free",
};
