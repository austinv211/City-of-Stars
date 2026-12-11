import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { errorMessage } from "@/lib/errorMessage";
import type { RulesetIndex } from "@/lib/ruleset/engine";
import type { Ability } from "@/lib/ruleset/schema";
import { applySync } from "../lib/applySync";
import { planLevelSync } from "../lib/buildSync";
import { addMissingClassFeatures } from "../lib/classFeatures";
import { loadHoldings } from "../lib/holdings";
import type { LevelUpBuilds } from "../lib/levelUp";
import { syncSpellSlots } from "../lib/spellSlotSync";
import type { CharacterWithScores } from "../types/character.types";

export interface LevelUpCommit {
  /** Null for a character the ruleset can't rebuild: only level, HP and slots change. */
  builds: LevelUpBuilds | null;
  ruleset: RulesetIndex | null;
  hpGain: number;
  abilityGains: Partial<Record<Ability, number>>;
  /** The subclass's display name, when one was picked at this level. */
  subclassName: string | null;
}

export function useLevelUp(character: CharacterWithScores) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function updateCharacter({ builds, hpGain, subclassName }: LevelUpCommit) {
    const level = character.level + 1;
    const hpMax = (character.hp_max ?? 0) + hpGain;
    // New HP reaches active encounters through the sync_character_to_participants trigger.
    const { error: e } = await supabase
      .from("characters")
      .update({
        level,
        hp_max: hpMax,
        hp_current: Math.min(hpMax, (character.hp_current ?? 0) + hpGain),
        hit_dice_current: Math.min(
          (character.hit_dice_current ?? character.level - 1) + 1,
          level,
        ),
        level_up_pending: false,
        subclass: subclassName ?? character.subclass,
        ...(builds && { build: builds.next }),
      })
      .eq("id", character.id);
    if (e) throw e;
  }

  /** Feat increases go into the base score, as every reader adds the background split. */
  async function raiseScores(gains: LevelUpCommit["abilityGains"]) {
    const sc = character.ability_scores;
    const entries = Object.entries(gains) as [Ability, number][];
    if (!sc || entries.length === 0) return;
    const { error: e } = await supabase
      .from("ability_scores")
      .update(Object.fromEntries(entries.map(([a, gain]) => [a, sc[a] + gain])))
      .eq("character_id", character.id);
    if (e) throw e;
  }

  async function commitLevelUp(commit: LevelUpCommit): Promise<void> {
    setLoading(true);
    setError(null);
    try {
      await updateCharacter(commit);
      await raiseScores(commit.abilityGains);
      const level = character.level + 1;
      if (commit.builds && commit.ruleset) {
        const holdings = await loadHoldings(character.id);
        await applySync(
          character.id,
          planLevelSync(
            commit.builds.before,
            commit.builds.after,
            commit.ruleset,
            holdings,
          ),
        );
      } else {
        await addMissingClassFeatures(character.id, character.class, level);
      }
      await syncSpellSlots(
        character.id,
        character.class,
        level,
        commit.subclassName ?? character.subclass,
      );
    } catch (err) {
      setError(errorMessage(err));
      throw err;
    } finally {
      setLoading(false);
    }
  }

  return { commitLevelUp, loading, error };
}
