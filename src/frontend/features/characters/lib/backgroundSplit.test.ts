import { describe, expect, it } from "vitest";
import { suggestedSplit } from "./backgroundSplit";

describe("suggestedSplit", () => {
  it("R4: a Sage Wizard starts with +2 Intelligence, not +2 Constitution", () => {
    expect(
      suggestedSplit(["constitution", "intelligence", "wisdom"], ["intelligence"]),
    ).toEqual({
      intelligence: 2,
      constitution: 1,
    });
  });

  it("R4: a class with two main abilities the background offers gets both (Monk Hermit)", () => {
    expect(
      suggestedSplit(["constitution", "wisdom", "charisma"], ["dexterity", "wisdom"]),
    ).toEqual({ wisdom: 2, constitution: 1 });
    expect(
      suggestedSplit(["strength", "dexterity", "wisdom"], ["dexterity", "wisdom"]),
    ).toEqual({ dexterity: 2, wisdom: 1 });
  });

  it("R4: with no overlap, the background's own order stands", () => {
    expect(
      suggestedSplit(["strength", "dexterity", "constitution"], ["charisma"]),
    ).toEqual({
      strength: 2,
      dexterity: 1,
    });
  });
});
