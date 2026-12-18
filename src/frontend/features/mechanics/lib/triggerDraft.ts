import type { TablesInsert } from "@/types/database";
import { checkDice } from "@/core/lib/diceInput";
import type { Trigger } from "@/core/lib/mechanics";

export type TriggerFields = Omit<
  TablesInsert<"mechanic_triggers">,
  "campaign_id" | "id" | "created_at"
>;

/** A new trigger's starting sentence: "When a long rest ends, subtract 1 from …". */
export function newTrigger(campaignId: string, meterId: string | null): Trigger {
  return {
    id: "",
    campaign_id: campaignId,
    event_kind: "long_rest",
    event_ability_id: null,
    event_meter_id: null,
    event_value: null,
    effect: "subtract",
    amount: "1",
    message: null,
    target: "same",
    target_meter_id: meterId,
    enabled: true,
    position: 0,
    created_at: "",
    addon_id: null,
    event_condition: null,
    addon_key: null,
    save_ability: null,
    save_dc: null,
  };
}

const usesAmount = (t: Trigger) => t.effect === "add" || t.effect === "subtract";

/** What's missing from a trigger, in plain words, or null when it's complete. */
function problem(t: Trigger): string | null {
  if (
    t.event_kind === "meter_reaches" &&
    (!t.event_meter_id || t.event_value === null)
  ) {
    return "Choose the meter and the value it reaches.";
  }
  if (t.effect === "notify")
    return t.message?.trim() ? null : "Type the message for the DM.";
  if (usesAmount(t) && !checkDice(t.amount ?? "").ok)
    return "Type an amount, like 2 or 1d6.";
  return t.target_meter_id ? null : "Choose the meter it changes.";
}

/**
 * Whether the DM's editor can change the trigger. Turn-start saves come only
 * from add-on bundles, and the editor offers neither part (decision 0098).
 */
export const editableTrigger = (t: Trigger) =>
  t.event_kind !== "turn_started" && t.effect !== "request_save";

/** Only the fields the trigger's event and effect use. */
function fieldsOf(t: Trigger): TriggerFields {
  const reaches = t.event_kind === "meter_reaches";
  const notify = t.effect === "notify";
  return {
    event_kind: t.event_kind,
    event_ability_id: t.event_kind === "ability_used" ? t.event_ability_id : null,
    event_meter_id: reaches ? t.event_meter_id : null,
    event_value: reaches ? t.event_value : null,
    event_condition: t.event_kind === "encounter_ended" ? t.event_condition : null,
    effect: t.effect,
    amount: usesAmount(t) ? (t.amount ?? "").trim() : null,
    message: notify ? (t.message ?? "").trim() : null,
    target: notify ? "same" : t.target,
    target_meter_id: notify ? null : t.target_meter_id,
  };
}

/**
 * Checks a trigger (R5) and keeps only the fields its event and effect use,
 * so a sentence edited back and forth saves cleanly.
 */
export function checkTrigger(
  t: Trigger,
): { error: string } | { fields: TriggerFields } {
  const error = problem(t);
  return error ? { error } : { fields: fieldsOf(t) };
}
