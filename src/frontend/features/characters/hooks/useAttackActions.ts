import { useState } from "react";
import { supabase } from "@/lib/supabase";
import type { AttackDraft } from "../lib/attackDraft";

/** Saving and deleting a character's hand-made attacks. */
export function useAttackActions(characterId: string, onRefresh: () => void) {
  const [saving, setSaving] = useState(false);

  async function addAttack(draft: AttackDraft) {
    setSaving(true);
    await supabase.from("character_attacks").insert({
      character_id: characterId,
      ...draft,
      name: draft.name.trim(),
      mastery: draft.mastery || null,
      versatile_sides: draft.versatile_sides || null,
      notes: draft.notes || null,
    });
    setSaving(false);
    onRefresh();
  }

  async function removeAttack(id: string) {
    await supabase.from("character_attacks").delete().eq("id", id);
    onRefresh();
  }

  return { saving, addAttack, removeAttack };
}
