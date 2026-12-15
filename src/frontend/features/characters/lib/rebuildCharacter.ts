import type { Wallet } from "@/core/lib/currency";
import { type CharacterWithScores } from "../types/character.types";
import { INITIAL_WIZARD_STATE, type WizardState } from "../types/wizard.types";

/**
 * Decision 0011: the creator's start state for rebuilding `character`. Who
 * they are carries over (name, pictures, story, personality); species,
 * class, background, scores and every choice start blank.
 */
export function rebuildStart(character: CharacterWithScores): WizardState {
  return {
    ...INITIAL_WIZARD_STATE,
    name: character.name,
    backstory: character.backstory ?? "",
    alignment: character.alignment ?? "",
    portraitPreviewUrl: character.portrait_url,
    rebuild: {
      characterId: character.id,
      name: character.name,
      campaignId: character.campaign_id,
      artUrl: character.art_url,
      money: character.money,
      personality: {
        personality_traits: character.personality_traits,
        ideals: character.ideals,
        bonds: character.bonds,
        flaws: character.flaws,
        features_notes: character.features_notes,
      },
    },
  };
}

/** Columns a rebuild copies onto the new row; none for a fresh creation. */
export function carriedColumns(state: WizardState) {
  if (!state.rebuild) return {};
  return { art_url: state.rebuild.artUrl, ...state.rebuild.personality };
}

/**
 * The new character's money: a rebuild keeps the original's wallet, since
 * a rebuild changes the build, not the story (decision 0046); a new
 * character gets its starting gold.
 */
export function openingWallet(state: WizardState, startingGold: Wallet): Wallet {
  return state.rebuild ? state.rebuild.money : startingGold;
}

/** A rebuild joins the original's campaign, whatever campaign is open. */
export function rebuildCampaign(state: WizardState, currentCampaignId: string): string {
  return state.rebuild?.campaignId ?? currentCampaignId;
}

/**
 * The original's portrait URL, while the player hasn't replaced or removed
 * it in the creator. Uploads never reuse a file name, so sharing it is safe.
 */
export function rebuildPortrait(state: WizardState): string | null {
  if (!state.rebuild || state.portraitFile) return null;
  return state.portraitPreviewUrl;
}
