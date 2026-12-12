import type { BuiltCharacter, RulesetIndex } from "@/lib/ruleset/engine";
import {
  lowerSet,
  planSync,
  preparedKeys,
  type CharacterHoldings,
  type SyncPlan,
} from "./buildSync";

/** The holdings once `plan` is applied: what the sheet would have afterwards. */
function withPlan(holdings: CharacterHoldings, plan: SyncPlan): CharacterHoldings {
  const expert = new Set(plan.newExpertise);
  return {
    ...holdings,
    skills: [
      ...holdings.skills.map((s) =>
        expert.has(s.skill) ? { ...s, is_expertise: true } : s,
      ),
      ...plan.newSkills.map((s) => ({ skill: s.skill, is_expertise: s.expertise })),
    ],
    saves: plan.lists.saving_throw_proficiencies ?? holdings.saves,
    tools: plan.lists.tool_proficiencies ?? holdings.tools,
    armor: plan.lists.armor_proficiencies ?? holdings.armor,
    weapons: plan.lists.weapon_proficiencies ?? holdings.weapons,
    languages: plan.lists.languages_known ?? holdings.languages,
    resistances: plan.lists.damage_resistances ?? holdings.resistances,
    features: [...holdings.features, ...plan.features.map((f) => f.name)],
    spells: [...holdings.spells, ...plan.spells.map((s) => s.name)],
    preparedSpells: [
      ...holdings.preparedSpells,
      ...plan.spells.filter((s) => s.is_prepared).map((s) => s.name),
      ...plan.prepare,
    ],
    resources: [...holdings.resources, ...plan.resources],
    darkvision: plan.stats.darkvision ?? holdings.darkvision,
    speed: plan.stats.speed ?? holdings.speed,
    climb: plan.stats.climb_speed ?? holdings.climb,
    swim: plan.stats.swim_speed ?? holdings.swim,
    fly: plan.stats.fly_speed ?? holdings.fly,
  };
}

/**
 * What a level-up adds: the new build's grants, minus anything the old build
 * already gave. Gaps from earlier levels are left for the sheet's prompt,
 * where the player sees and accepts them (decision 0006).
 */
export function planLevelSync(
  before: BuiltCharacter,
  after: BuiltCharacter,
  ruleset: RulesetIndex,
  holdings: CharacterHoldings,
): SyncPlan {
  const assumed = withPlan(holdings, planSync(before, ruleset, holdings));
  const plan = planSync(after, ruleset, assumed);
  const wasPrepared = preparedKeys(before);
  const held = lowerSet(assumed.spells);
  const prepare = [...preparedKeys(after)]
    .filter((key) => !wasPrepared.has(key))
    .map((key) => ruleset.get("spell", key)?.name)
    .filter(
      (name): name is string => name !== undefined && held.has(name.toLowerCase()),
    );
  return { ...plan, prepare };
}
