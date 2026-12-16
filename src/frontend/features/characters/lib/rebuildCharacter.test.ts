import { describe, expect, it } from "vitest";
import { type CharacterWithScores } from "../types/character.types";
import { INITIAL_WIZARD_STATE } from "../types/wizard.types";
import {
  carriedColumns,
  openingWallet,
  rebuildCampaign,
  rebuildPortrait,
  rebuildStart,
} from "./rebuildCharacter";

/** Decision 0011: a rebuild keeps who the character is and nothing of the rules. */

const lyra = {
  id: "lyra",
  campaign_id: "vault",
  owner_id: "player1",
  name: "Lyra Dawnwhisper",
  species: "Elf",
  class: "Wizard",
  background: "Sage",
  level: 5,
  portrait_url: "https://cdn/p1/lyra/portrait-1.png",
  art_url: "https://cdn/p1/lyra/art-1.png",
  backstory: "Raised in the observatory.",
  alignment: "Neutral Good",
  personality_traits: "Hums while reading.",
  ideals: "Knowledge",
  bonds: "The lost star chart",
  flaws: null,
  features_notes: "Owes the guild a favour",
  build: { ruleset: "dnd-2024" },
  money: { gp: 212, sp: 4 },
} as unknown as CharacterWithScores;

describe("rebuildCharacter", () => {
  it("R1, R2: starts the creator with the character's flavor and every rules field blank", () => {
    const state = rebuildStart(lyra);
    expect(state).toMatchObject({
      step: 1,
      name: "Lyra Dawnwhisper",
      backstory: "Raised in the observatory.",
      alignment: "Neutral Good",
      portraitFile: null,
      portraitPreviewUrl: "https://cdn/p1/lyra/portrait-1.png",
      species: "",
      characterClass: "",
      background: "",
      backgroundAbilities: {},
      decisions: {},
      baseAbilityScores: INITIAL_WIZARD_STATE.baseAbilityScores,
    });
    expect(state.rebuild).toMatchObject({
      characterId: "lyra",
      name: "Lyra Dawnwhisper",
    });
  });

  it("R3: the new row carries full art and personality, and goes in the original's campaign", () => {
    const state = rebuildStart(lyra);
    expect(carriedColumns(state)).toEqual({
      art_url: "https://cdn/p1/lyra/art-1.png",
      personality_traits: "Hums while reading.",
      ideals: "Knowledge",
      bonds: "The lost star chart",
      flaws: null,
      features_notes: "Owes the guild a favour",
    });
    expect(rebuildCampaign(state, "other-campaign")).toBe("vault");
  });

  it("R3: a normal creation carries nothing and uses the current campaign", () => {
    expect(carriedColumns(INITIAL_WIZARD_STATE)).toEqual({});
    expect(rebuildCampaign(INITIAL_WIZARD_STATE, "current")).toBe("current");
  });

  it("R5: the carried portrait is kept unless the player replaced or removed it", () => {
    const state = rebuildStart(lyra);
    expect(rebuildPortrait(state)).toBe("https://cdn/p1/lyra/portrait-1.png");
    expect(rebuildPortrait({ ...state, portraitPreviewUrl: null })).toBeNull();
    const replaced = { ...state, portraitFile: new File([], "new.png") };
    expect(rebuildPortrait(replaced)).toBeNull();
    expect(rebuildPortrait(INITIAL_WIZARD_STATE)).toBeNull();
  });

  it("decision 0046: a rebuild keeps the wallet; a new character gets its starting gold", () => {
    const kit = { gp: 15 };
    expect(openingWallet(rebuildStart(lyra), kit)).toEqual({ gp: 212, sp: 4 });
    expect(openingWallet(INITIAL_WIZARD_STATE, kit)).toEqual({ gp: 15 });
  });
});
