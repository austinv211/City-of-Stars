import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import type { CharacterFeature } from "../types/character.types";

export interface NewFeature {
  name: string;
  level_gained: number;
  description: string;
  choice: string;
}

async function fetchFeatures(characterId: string): Promise<CharacterFeature[]> {
  const { data } = await supabase
    .from("character_features")
    .select("*")
    .eq("character_id", characterId)
    .order("level_gained", { ascending: true })
    .order("sort_order", { ascending: true });
  return (data ?? []) as CharacterFeature[];
}

/** A character's feature rows, kept live, with the panel's edits. */
export function useCharacterFeatures(characterId: string) {
  const [features, setFeatures] = useState<CharacterFeature[]>([]);

  const load = useCallback(
    () => fetchFeatures(characterId).then(setFeatures),
    [characterId],
  );

  useEffect(() => {
    const channel = supabase
      .channel(`character-features:${characterId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "character_features",
          filter: `character_id=eq.${characterId}`,
        },
        () => void load(),
      )
      .subscribe();
    void load();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [characterId, load]);

  /** A hand-added row: source "custom", never removed by a sync (decision 0016). */
  async function addFeature(f: NewFeature) {
    await supabase.from("character_features").insert({
      character_id: characterId,
      name: f.name,
      level_gained: f.level_gained,
      source: "custom",
      description: f.description || null,
      choice: f.choice || null,
      sort_order: f.level_gained * 100 + 99,
    });
    await load();
  }

  async function removeFeature(id: string) {
    await supabase.from("character_features").delete().eq("id", id);
    await load();
  }

  /** The row's note (decision 0018); empty clears it. */
  async function saveNote(id: string, note: string) {
    await supabase
      .from("character_features")
      .update({ choice: note || null })
      .eq("id", id);
    await load();
  }

  return { features, addFeature, removeFeature, saveNote };
}
