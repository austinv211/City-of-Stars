import { useAuth } from "@/core/context/AuthContext";
import { supabase } from "@/lib/supabase";
import { logAudit } from "../lib/auditLog";
import type { Character } from "../types/character.types";

export type ProfField =
  | "armor_proficiencies"
  | "weapon_proficiencies"
  | "tool_proficiencies"
  | "languages_known";

/** Add to and remove from a character's proficiency lists, with an audit entry. */
export function useProficiencyLists(character: Character, onRefresh: () => void) {
  const { user } = useAuth();

  async function update(field: ProfField, newValues: string[]) {
    const oldValues = character[field];
    await supabase
      .from("characters")
      .update({ [field]: newValues })
      .eq("id", character.id);
    if (user) {
      await logAudit(
        character.id,
        user.id,
        field,
        oldValues.join(", "),
        newValues.join(", "),
      );
    }
    onRefresh();
  }

  return {
    add: (field: ProfField, value: string) => {
      if (character[field].includes(value)) return;
      void update(field, [...character[field], value]);
    },
    remove: (field: ProfField, value: string) => {
      void update(
        field,
        character[field].filter((v) => v !== value),
      );
    },
  };
}
