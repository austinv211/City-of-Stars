import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/core/context/AuthContext";
import { logAudit } from "../lib/auditLog";
import type { CharacterWithScores } from "../types/character.types";

export type HpUpdate = Partial<{
  hp_current: number;
  hp_max: number;
  hp_temp: number;
  hit_dice_current: number;
  death_save_successes: number;
  death_save_failures: number;
}>;

/**
 * Saves the HP card's numbers and logs each change. Encounter combatants
 * follow through the sync_character_to_participants trigger.
 */
export function useHpSave(character: CharacterWithScores, onRefresh: () => void) {
  const { user } = useAuth();
  const [saving, setSaving] = useState(false);

  async function save(updates: HpUpdate) {
    setSaving(true);
    await supabase.from("characters").update(updates).eq("id", character.id);
    if (user) {
      const before = character as unknown as Record<string, number | null>;
      for (const [key, val] of Object.entries(updates)) {
        await logAudit(
          character.id,
          user.id,
          key,
          String(before[key] ?? ""),
          String(val),
        );
      }
    }
    setSaving(false);
    onRefresh();
  }

  return { save, saving };
}
