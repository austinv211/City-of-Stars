import { describe, expect, it } from "vitest";
import { abilityDraft, checkAbility, checkMeter, meterDraft } from "./drafts";

describe("checkMeter", () => {
  it("R2: a valid draft becomes the row", () => {
    const r = checkMeter({
      ...meterDraft(),
      name: " Heat ",
      max: "3",
      color: "copper",
    });
    expect(r).toEqual({
      fields: {
        name: "Heat",
        description: null,
        scope: "character",
        color: "copper",
        min_value: 0,
        max_value: 3,
        start_value: 0,
      },
    });
  });

  it("R2: problems are explained in plain words", () => {
    expect(checkMeter({ ...meterDraft(), name: "" })).toEqual({
      error: "Give the meter a name.",
    });
    expect(checkMeter({ ...meterDraft(), name: "X", max: "0" })).toEqual({
      error: "The highest value must be above the lowest.",
    });
    expect(checkMeter({ ...meterDraft(), name: "X", start: "9" })).toEqual({
      error: "Start somewhere from 0 to 5.",
    });
    const decimal = checkMeter({ ...meterDraft(), name: "X", max: "2.5" });
    expect("error" in decimal && decimal.error).toContain("whole numbers");
  });
});

describe("checkAbility", () => {
  it("R4: approval by default, no cost unless a meter is chosen", () => {
    expect(checkAbility({ ...abilityDraft(), name: "Shout" })).toEqual({
      fields: {
        name: "Shout",
        description: null,
        cost_meter_id: null,
        cost_amount: 0,
        who: "approval",
        slot: null,
        all_characters: true,
        character_ids: [],
      },
    });
  });

  it("R4: a cost needs a whole number, and chosen characters need at least one", () => {
    expect(
      checkAbility({
        ...abilityDraft(),
        name: "Jump",
        costMeterId: "m",
        costAmount: "x",
      }),
    ).toEqual({ error: "Type the cost as a whole number, like 2." });
    expect(
      checkAbility({ ...abilityDraft(), name: "Jump", allCharacters: false }),
    ).toEqual({
      error: "Choose at least one character, or let everyone use it.",
    });
  });
});
