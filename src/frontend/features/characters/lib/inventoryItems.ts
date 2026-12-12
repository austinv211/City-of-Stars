import { supabase } from "@/lib/supabase";
import type { EquipmentEntry } from "./equipmentCatalog";

/** The inventory columns a catalog item fills: its name, stats line and weight. */
export const inventoryFields = (entry: EquipmentEntry) => ({
  item_name: entry.name,
  description: entry.summary,
  weight: entry.weight,
});

export async function addToInventory(characterId: string, entry: EquipmentEntry): Promise<void> {
  const { error } = await supabase.from("character_inventory").insert({
    character_id: characterId,
    ...inventoryFields(entry),
    quantity: 1,
    is_equipped: false,
  });
  if (error) throw error;
}
