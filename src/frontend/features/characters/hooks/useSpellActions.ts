import { supabase } from "@/lib/supabase";
import type { SpellDraft } from "../lib/spellDraft";
import type { CharacterSpell } from "../types/character.types";

/** The spell list's writes; each refreshes the sheet when done. */
export function useSpellActions(characterId: string, onRefresh: () => void) {
  const spells = () => supabase.from("character_spells");
  return {
    add: async (draft: SpellDraft) => {
      await spells().insert({
        character_id: characterId,
        name: draft.name.trim(),
        level: draft.level,
        school: draft.school || null,
        is_prepared: draft.level === 0 ? true : draft.is_prepared,
        is_ritual: draft.is_ritual,
        concentration: draft.concentration,
        casting_time: draft.casting_time || null,
        range_text: draft.range_text || null,
        components: draft.components
          ? draft.components
              .split(",")
              .map((c) => c.trim())
              .filter(Boolean)
          : null,
        description: draft.description || null,
        damage_type: draft.damage_type || null,
        attack_type: draft.attack_type || null,
        damage_dice: draft.damage_dice || null,
      });
      onRefresh();
    },
    remove: async (id: string) => {
      await spells().delete().eq("id", id);
      onRefresh();
    },
    togglePrepared: async (spell: CharacterSpell) => {
      await spells().update({ is_prepared: !spell.is_prepared }).eq("id", spell.id);
      onRefresh();
    },
    setAbility: async (ability: string) => {
      await supabase
        .from("characters")
        .update({ spellcasting_ability: ability || null })
        .eq("id", characterId);
      onRefresh();
    },
  };
}

export type SpellActions = ReturnType<typeof useSpellActions>;
