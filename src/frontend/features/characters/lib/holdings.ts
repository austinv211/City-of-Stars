import { supabase } from "@/lib/supabase";
import { legacyBuild, parseBuild, type Build } from "@/lib/ruleset/build";
import type { RulesetIndex } from "@/lib/ruleset/engine";
import type { Character, CharacterWithScores } from "../types/character.types";
import type { CharacterHoldings } from "./buildSync";

/**
 * The character's build: the stored one (decision 0009), or for a character
 * made before builds, the closest the ruleset can reconstruct. Null when its
 * species, background or class isn't in the ruleset.
 */
export function characterBuild(
  ruleset: RulesetIndex,
  c: CharacterWithScores,
): Build | null {
  const stored = parseBuild(c.build);
  if (stored) return { ...stored, selection: { ...stored.selection, level: c.level } };
  const sc = c.ability_scores;
  return legacyBuild(ruleset, {
    species: c.species,
    background: c.background,
    class: c.class,
    subclass: c.subclass,
    level: c.level,
    backgroundBonusPrimary: sc?.background_bonus_primary ?? null,
    backgroundBonusSecondary: sc?.background_bonus_secondary ?? null,
    baseScores: sc
      ? {
          strength: sc.strength,
          dexterity: sc.dexterity,
          constitution: sc.constitution,
          intelligence: sc.intelligence,
          wisdom: sc.wisdom,
          charisma: sc.charisma,
        }
      : undefined,
  });
}

/** Everything planSync compares against, read fresh so a sync never doubles up. */
export async function loadHoldings(characterId: string): Promise<CharacterHoldings> {
  const rows = <T>(table: string, columns: string) =>
    supabase
      .from(table)
      .select(columns)
      .eq("character_id", characterId)
      .overrideTypes<T[], { merge: false }>();
  const [character, skills, features, spells, resources] = await Promise.all([
    supabase.from("characters").select("*").eq("id", characterId).single<Character>(),
    rows<CharacterHoldings["skills"][number]>(
      "character_proficiencies",
      "skill, is_expertise",
    ),
    rows<{ name: string }>("character_features", "name"),
    rows<{ name: string; is_prepared: boolean }>(
      "character_spells",
      "name, is_prepared",
    ),
    rows<CharacterHoldings["resources"][number]>("character_resources", "name, max"),
  ]);
  for (const r of [character, skills, features, spells, resources])
    if (r.error) throw r.error;
  const c = character.data;
  if (!c) throw new Error("Character not found");
  return {
    skills: skills.data ?? [],
    saves: c.saving_throw_proficiencies,
    tools: c.tool_proficiencies,
    armor: c.armor_proficiencies,
    weapons: c.weapon_proficiencies,
    languages: c.languages_known,
    resistances: c.damage_resistances,
    features: (features.data ?? []).map((f) => f.name),
    spells: (spells.data ?? []).map((s) => s.name),
    preparedSpells: (spells.data ?? []).filter((s) => s.is_prepared).map((s) => s.name),
    resources: resources.data ?? [],
    darkvision: c.darkvision,
    blindsight: c.blindsight,
    tremorsense: c.tremorsense,
    truesight: c.truesight,
    size: c.size,
    speed: c.speed,
    climb: c.climb_speed,
    swim: c.swim_speed,
    fly: c.fly_speed,
  };
}
