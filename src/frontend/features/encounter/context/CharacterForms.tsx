import { createContext, useContext } from "react";
import type { Transformation } from "@/features/characters/types/character.types";

/**
 * Each campaign character's current form, by character id (decision 0058),
 * so every portrait on the encounter screen can show it. Kept live by the
 * screen's characters subscription. Outside the screen there's no campaign,
 * and portraits draw as they are.
 */
export interface CharacterForms {
  campaignId: string | null;
  forms: ReadonlyMap<string, Transformation | null>;
}

export const CharacterFormsContext = createContext<CharacterForms>({
  campaignId: null,
  forms: new Map(),
});

export function useCharacterForms(): CharacterForms {
  return useContext(CharacterFormsContext);
}
