import { supabase } from "@/lib/supabase";
import type { Advantage, RollKind } from "./rollRequests";

const MESSAGES: Record<string, string> = {
  "42501": "Only the DM can ask, and only a character's player can answer.",
  "40001": "This roll was already answered or closed.",
  "22023": "Check what to roll and who to ask.",
};

async function call<T>(
  p: PromiseLike<{ data: unknown; error: { code?: string; message?: string } | null }>,
) {
  const { data, error } = await p;
  if (error) {
    throw new Error(MESSAGES[error.code ?? ""] ?? "That didn't go through. Try again.");
  }
  return data as T;
}

export interface NewRollRequest {
  campaignId: string;
  characterIds: string[];
  kind: RollKind;
  ability?: string;
  skill?: string;
  dice?: string;
  dc?: number;
  showDc: boolean;
  advantage: Advantage;
  message: string;
  encounterId?: string;
  /**
   * What a total under the DC does to that target, applied by the database:
   * set a character meter (decision 0081) or become a Polymorph's Beast (0092).
   */
  onFail?:
    | { meter_id: string; value: number }
    | { transformation: { kind: "polymorph"; form: string; hp: number } };
  /** Asking again with a key the campaign already used sends nothing. */
  key?: string;
}

/** The DM asks characters for a roll (R20). Returns the request's id. */
export function requestRoll(r: NewRollRequest) {
  return call<string>(
    supabase.rpc("request_roll", {
      p_campaign_id: r.campaignId,
      p_character_ids: r.characterIds,
      p_kind: r.kind,
      p_ability: r.ability,
      p_skill: r.skill,
      p_dice: r.dice,
      p_dc: r.dc,
      p_show_dc: r.showDc,
      p_advantage: r.advantage,
      p_message: r.message,
      p_encounter_id: r.encounterId,
      p_on_fail: r.onFail,
      p_key: r.key,
    }),
  );
}

/** A player answers for their character (R22); logged by the database. */
export function answerRollRequest(
  targetId: string,
  face: number,
  modifier: number,
  method: "app" | "table",
) {
  return call<{ total: number }>(
    supabase.rpc("answer_roll_request", {
      p_target_id: targetId,
      p_natural: face,
      p_modifier: modifier,
      p_method: method,
    }),
  );
}

/** The DM closes a request, or cancels it (R23). */
export function closeRollRequest(requestId: string, cancel = false) {
  return call<null>(
    supabase.rpc("close_roll_request", { p_request_id: requestId, p_cancel: cancel }),
  );
}
