import type { SpellContent } from "@/lib/ruleset/schema";
import { spellRow } from "./buildSync";

/** A spell being added, as the Add Spell form edits it. */
export interface SpellDraft {
  name: string;
  level: number;
  school: string;
  is_prepared: boolean;
  is_ritual: boolean;
  concentration: boolean;
  casting_time: string;
  range_text: string;
  /** Comma-separated, as typed: "V, S, M". */
  components: string;
  description: string;
  damage_type: string;
  attack_type: string;
  damage_dice: string;
}

export const BLANK_DRAFT: SpellDraft = {
  name: "",
  level: 0,
  school: "",
  is_prepared: false,
  is_ritual: false,
  concentration: false,
  casting_time: "Action",
  range_text: "",
  components: "",
  description: "",
  damage_type: "",
  attack_type: "",
  damage_dice: "",
};

/** The form filled in from one of our 2024 spells. */
export function draftFromSpell(spell: SpellContent): SpellDraft {
  const row = spellRow(spell, false);
  return {
    ...row,
    components: row.components.join(", "),
    damage_type: row.damage_type ?? "",
    attack_type: row.attack_type ?? "",
    damage_dice: row.damage_dice ?? "",
  };
}
