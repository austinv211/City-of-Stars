import { supabase } from "@/lib/supabase";
import { setMoney } from "@/core/lib/money";
import type { Wallet } from "@/core/lib/currency";
import type { AbilityName, CharacterWithScores } from "../types/character.types";

/** The sheet's direct edits to the character row and its scores. */
export function useCharacterWrites(
  character: CharacterWithScores,
  onRefresh: () => void,
) {
  const characters = () => supabase.from("characters");
  return {
    /** Stores the base score that, with the background bonus, gives `finalValue`. */
    saveAbilityScore: async (ability: AbilityName, finalValue: number) => {
      const scores = character.ability_scores;
      const primaryBonus = scores?.background_bonus_primary === ability ? 2 : 0;
      const secondaryBonus = scores?.background_bonus_secondary === ability ? 1 : 0;
      await supabase
        .from("ability_scores")
        .update({ [ability]: Math.max(1, finalValue - primaryBonus - secondaryBonus) })
        .eq("character_id", character.id);
      onRefresh();
    },
    saveField: async (fields: Partial<Record<string, number>>) => {
      await characters().update(fields).eq("id", character.id);
      onRefresh();
    },
    saveSavingThrows: async (next: string[]) => {
      await characters()
        .update({ saving_throw_proficiencies: next })
        .eq("id", character.id);
      onRefresh();
    },
    /** Refused (40001) if the money changed since `expected` was shown. */
    saveMoney: async (expected: Wallet, next: Wallet) => {
      await setMoney(character.id, expected, next);
      onRefresh();
    },
  };
}

export type CharacterWrites = ReturnType<typeof useCharacterWrites>;
