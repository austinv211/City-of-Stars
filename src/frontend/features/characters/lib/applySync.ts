import { supabase } from "@/lib/supabase";
import type { SyncPlan } from "./buildSync";

/** Writes a plan. Each table is one request, so a failure leaves earlier ones applied. */
export async function applySync(characterId: string, plan: SyncPlan): Promise<void> {
  const columns = {
    ...plan.lists,
    ...plan.stats,
    ...(plan.size ? { size: plan.size } : {}),
  };
  if (Object.keys(columns).length) {
    const { error } = await supabase
      .from("characters")
      .update(columns)
      .eq("id", characterId);
    if (error) throw error;
  }
  const inserts = [
    plan.newSkills.length &&
      supabase.from("character_proficiencies").insert(
        plan.newSkills.map((s) => ({
          character_id: characterId,
          skill: s.skill,
          source: s.source,
          is_expertise: s.expertise,
        })),
      ),
    plan.newExpertise.length &&
      supabase
        .from("character_proficiencies")
        .update({ is_expertise: true })
        .eq("character_id", characterId)
        .in("skill", plan.newExpertise),
    plan.features.length &&
      supabase
        .from("character_features")
        .insert(plan.features.map((f) => ({ ...f, character_id: characterId }))),
    plan.spells.length &&
      supabase
        .from("character_spells")
        .insert(plan.spells.map((s) => ({ ...s, character_id: characterId }))),
    plan.prepare.length &&
      supabase
        .from("character_spells")
        .update({ is_prepared: true })
        .eq("character_id", characterId)
        .in("name", plan.prepare),
    plan.resources.length &&
      supabase.from("character_resources").insert(
        plan.resources.map((r) => ({
          character_id: characterId,
          name: r.name,
          max: r.max,
          current: r.max,
        })),
      ),
  ];
  for (const request of inserts) {
    if (!request) continue;
    const { error } = await request;
    if (error) throw error;
  }
  await raiseResources(characterId, plan.raisedResources);
}

async function raiseResources(
  characterId: string,
  raised: SyncPlan["raisedResources"],
) {
  if (!raised.length) return;
  const { data, error } = await supabase
    .from("character_resources")
    .select("id, name, current")
    .eq("character_id", characterId)
    .in(
      "name",
      raised.map((r) => r.name),
    )
    .overrideTypes<{ id: string; name: string; current: number }[], { merge: false }>();
  if (error) throw error;
  for (const row of data) {
    const r = raised.find((x) => x.name === row.name);
    if (!r) continue;
    const { error: e } = await supabase
      .from("character_resources")
      .update({ max: r.max, current: row.current + r.gain })
      .eq("id", row.id);
    if (e) throw e;
  }
}
