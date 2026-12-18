import { supabase } from "@/lib/supabase";
import type { AbilityDetails } from "./mechanics";

/** Plain-word message for a failed mechanics call. */
export function mechanicsError(code: string | undefined): string {
  switch (code) {
    case "42501":
      return "You can't do that for this character.";
    case "40001":
      return "Someone answered this already.";
    case "22023":
      return "That ability isn't available to this character right now.";
    default:
      return "That didn't go through. Try again.";
  }
}

async function call<T>(
  p: PromiseLike<{ data: unknown; error: { code?: string } | null }>,
) {
  const { data, error } = await p;
  if (error) throw new Error(mechanicsError(error.code));
  return data as T;
}

/** The DM sets a meter value by hand (R7); clamped and logged by the database. */
export function setMeterValue(
  meterId: string,
  value: number,
  characterId?: string,
  notes?: string,
) {
  return call<{ value: number }>(
    supabase.rpc("set_meter_value", {
      p_meter_id: meterId,
      p_value: value,
      p_character_id: characterId,
      p_notes: notes,
    }),
  );
}

/**
 * Uses an ability: applied now, or a request when it needs the DM (R4, R7).
 * A transforming ability takes the form to apply (decision 0060).
 */
export function activateAbility(
  abilityId: string,
  characterId: string,
  details?: AbilityDetails,
) {
  return call<{ status: "applied" | "requested"; request_id?: string }>(
    supabase.rpc("use_ability", {
      p_ability_id: abilityId,
      p_character_id: characterId,
      p_details: details,
    }),
  );
}

/** The DM approves or declines a request in one tap (R7). */
export function answerAbilityRequest(requestId: string, approve: boolean) {
  return call<{ status: string }>(
    supabase.rpc("answer_ability_request", {
      p_request_id: requestId,
      p_approve: approve,
    }),
  );
}

/** A player takes back their own request while it waits (#60, decision 0097). */
export async function withdrawAbilityRequest(requestId: string) {
  await call(supabase.rpc("withdraw_ability_request", { p_request_id: requestId }));
}

/** Runs a character's short or long rest triggers (R5). */
export function restMechanics(characterId: string, kind: "short" | "long") {
  return call<{ status: string }>(
    supabase.rpc("rest_mechanics", { p_character_id: characterId, p_kind: kind }),
  );
}

/** The DM has read a trigger's notice. */
export async function dismissNotice(id: string) {
  await supabase.from("mechanic_notices").update({ seen: true }).eq("id", id);
}
