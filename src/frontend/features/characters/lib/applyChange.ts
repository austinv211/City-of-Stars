import { supabase } from "@/lib/supabase";
import type { Ability } from "@/lib/ruleset/schema";
import type { AbilityScores } from "../types/character.types";
import { applySync } from "./applySync";
import type { ChangePlan, RemovalPlan } from "./changePlan";

/** Takes off what only the old picks gave (decision 0016). Custom rows stay. */
async function applyRemoval(characterId: string, remove: RemovalPlan): Promise<void> {
  const rows = (table: string) =>
    supabase.from(table).delete().eq("character_id", characterId);
  const requests = [
    remove.skills.length && rows("character_proficiencies").in("skill", remove.skills),
    remove.unexpert.length &&
      supabase
        .from("character_proficiencies")
        .update({ is_expertise: false })
        .eq("character_id", characterId)
        .in("skill", remove.unexpert),
    remove.features.length &&
      rows("character_features").in("name", remove.features).neq("source", "custom"),
    remove.spells.length && rows("character_spells").in("name", remove.spells),
    remove.resources.length && rows("character_resources").in("name", remove.resources),
  ];
  for (const request of requests) {
    if (!request) continue;
    const { error } = await request;
    if (error) throw error;
  }
}

export interface SheetNumbers {
  /** Stored base scores, which ability changes go into; null when the sheet has none. */
  scores: AbilityScores | null;
  hpMax: number;
  hpCurrent: number;
}

/**
 * Writes a change: removals first, so the additions' full list values and
 * the lowered senses land last.
 */
export async function applyChange(
  characterId: string,
  plan: ChangePlan,
  sheet: SheetNumbers,
): Promise<void> {
  await applyRemoval(characterId, plan.remove);
  const hpMax = Math.max(1, sheet.hpMax + plan.hp);
  const columns = {
    ...plan.remove.lists,
    ...plan.remove.stats,
    ...(plan.hp !== 0 && {
      hp_max: hpMax,
      hp_current: Math.min(hpMax, Math.max(0, sheet.hpCurrent + plan.hp)),
    }),
  };
  if (Object.keys(columns).length) {
    const { error } = await supabase
      .from("characters")
      .update(columns)
      .eq("id", characterId);
    if (error) throw error;
  }
  const scores = Object.entries(plan.abilities) as [Ability, number][];
  const base = sheet.scores;
  if (base && scores.length) {
    const { error } = await supabase
      .from("ability_scores")
      .update(Object.fromEntries(scores.map(([a, d]) => [a, base[a] + d])))
      .eq("character_id", characterId);
    if (error) throw error;
  }
  await applySync(characterId, plan.add);
}
