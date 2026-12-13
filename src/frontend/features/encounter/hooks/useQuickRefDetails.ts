import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import type {
  CharacterFeature,
  CharacterResource,
  CharacterSpell,
} from "@/features/characters/types/character.types";

/** The spells, resources and features the encounter quick reference lists. */
export function useQuickRefDetails(characterId: string) {
  const [spells, setSpells] = useState<CharacterSpell[]>([]);
  const [resources, setResources] = useState<CharacterResource[]>([]);
  const [features, setFeatures] = useState<CharacterFeature[]>([]);

  useEffect(() => {
    void supabase
      .from("character_spells")
      .select("*")
      .eq("character_id", characterId)
      .order("level")
      .order("name")
      .then(({ data }) => setSpells((data as CharacterSpell[] | null) ?? []));
    void supabase
      .from("character_resources")
      .select("*")
      .eq("character_id", characterId)
      .order("sort_order")
      .then(({ data }) => setResources((data as CharacterResource[] | null) ?? []));
    void supabase
      .from("character_features")
      .select("*")
      .eq("character_id", characterId)
      .order("level_gained")
      .order("sort_order")
      .then(({ data }) => setFeatures((data as CharacterFeature[] | null) ?? []));
  }, [characterId]);

  return { spells, resources, features };
}
