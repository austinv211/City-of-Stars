import { useState } from "react";
import { supabase } from "@/lib/supabase";
import type { CharacterInventoryItem } from "../types/character.types";

/** An item being added: as typed, so weight may be blank. */
export interface NewItem {
  item_name: string;
  quantity: number;
  description: string;
  weight: string;
}

export const BLANK_ITEM: NewItem = {
  item_name: "",
  quantity: 1,
  description: "",
  weight: "",
};

/** Adding, removing, equipping and attuning a character's items. */
export function useInventoryActions(
  characterId: string,
  campaignId: string | undefined,
  onRefresh: () => void,
) {
  const [saving, setSaving] = useState(false);

  async function addItem(form: NewItem) {
    const name = form.item_name.trim();
    if (!name) return;
    const shared = {
      item_name: name,
      description: form.description || null,
      weight: form.weight ? Number(form.weight) : null,
    };
    setSaving(true);
    await supabase.from("character_inventory").insert({
      character_id: characterId,
      ...shared,
      quantity: form.quantity,
      is_equipped: false,
    });
    // The campaign's shared catalogue, so others can find it. Best effort.
    if (campaignId) {
      await supabase
        .from("campaign_items")
        .upsert(
          { campaign_id: campaignId, ...shared },
          { onConflict: "campaign_id,item_name", ignoreDuplicates: true },
        )
        .then(
          () => undefined,
          () => undefined,
        );
    }
    setSaving(false);
    onRefresh();
  }

  async function update(id: string, change: Partial<CharacterInventoryItem>) {
    await supabase.from("character_inventory").update(change).eq("id", id);
    onRefresh();
  }

  async function removeItem(id: string) {
    await supabase.from("character_inventory").delete().eq("id", id);
    onRefresh();
  }

  return {
    saving,
    addItem,
    removeItem,
    toggleEquipped: (item: CharacterInventoryItem) =>
      update(item.id, { is_equipped: !item.is_equipped }),
    toggleAttuned: (item: CharacterInventoryItem) =>
      update(item.id, { is_attuned: !item.is_attuned }),
    /** One pact weapon at a time: clear the old bond before making the new one. */
    togglePact: async (item: CharacterInventoryItem) => {
      if (!item.is_pact_weapon)
        await supabase
          .from("character_inventory")
          .update({ is_pact_weapon: false })
          .eq("character_id", characterId)
          .eq("is_pact_weapon", true);
      await update(item.id, { is_pact_weapon: !item.is_pact_weapon });
    },
  };
}
