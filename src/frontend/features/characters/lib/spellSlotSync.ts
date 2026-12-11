import { supabase } from "@/lib/supabase";
import { slotsForClass } from "../data/spellSlots";

/**
 * Sets the slot totals for a class level, keeping expended counts. Walks all
 * nine levels so a total that drops to 0 is removed: Warlock Pact Magic moves
 * its slots up a level each tier, which would otherwise leave a stale row.
 */
export async function syncSpellSlots(
  characterId: string,
  className: string,
  level: number,
  subclass: string | null,
): Promise<void> {
  const totals = slotsForClass(className, level, subclass);
  const { data: rows, error } = await supabase
    .from("character_spell_slots")
    .select("spell_level")
    .eq("character_id", characterId)
    .overrideTypes<{ spell_level: number }[], { merge: false }>();
  if (error) throw error;
  const held = new Set(rows.map((r) => r.spell_level));

  for (let i = 0; i < 9; i++) {
    const spellLevel = i + 1;
    const total = totals[i];
    const slot = supabase.from("character_spell_slots");
    const request =
      total > 0
        ? held.has(spellLevel)
          ? slot
              .update({ slots_total: total })
              .eq("character_id", characterId)
              .eq("spell_level", spellLevel)
          : slot.insert({
              character_id: characterId,
              spell_level: spellLevel,
              slots_total: total,
              slots_expended: 0,
            })
        : held.has(spellLevel)
          ? slot.delete().eq("character_id", characterId).eq("spell_level", spellLevel)
          : null;
    if (!request) continue;
    const { error: e } = await request;
    if (e) throw e;
  }
}
