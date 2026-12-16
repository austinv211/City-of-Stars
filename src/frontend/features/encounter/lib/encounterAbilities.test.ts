import { describe, expect, it } from "vitest";
import type { Ability } from "@/core/lib/mechanics";
import { abilitiesBySlot } from "./encounterAbilities";

const ability = (over: Partial<Ability>): Ability =>
  ({
    id: "a",
    name: "Jump-Cut",
    enabled: true,
    slot: "bonus",
    who: "approval",
    all_characters: true,
    character_ids: [],
    ...over,
  }) as Ability;

describe("abilitiesBySlot", () => {
  it("Crimson Thirst R8: an ability that heals is left to its add-on (0078)", () => {
    const slots = abilitiesBySlot([ability({ heals: true })], "char", false);
    expect(slots.bonus).toBeUndefined();
  });

  it("Crimson Thirst R5: an ability with an add-on effect is left to its add-on (0083)", () => {
    const slots = abilitiesBySlot([ability({ effect: "feed" })], "char", false);
    expect(slots.bonus).toBeUndefined();
  });

  it("Wild Forms R6: an ability that takes a form is left to its add-on", () => {
    const slots = abilitiesBySlot([ability({ transforms: true })], "char", false);
    expect(slots.bonus).toBeUndefined();
  });

  it("R8: groups a character's abilities under their encounter slot", () => {
    const slots = abilitiesBySlot(
      [
        ability({}),
        ability({ id: "b", name: "Snap", slot: "reaction" }),
        ability({ id: "c", slot: "free" }),
      ],
      "char",
      false,
    );
    expect(slots.bonus?.map((a) => a.name)).toEqual(["Jump-Cut"]);
    expect(slots.reaction?.map((a) => a.name)).toEqual(["Snap"]);
    expect(slots.action).toBeUndefined();
  });

  it("R8: leaves out abilities that are off, for other characters, or DM only for a player", () => {
    const slots = abilitiesBySlot(
      [
        ability({ enabled: false }),
        ability({ id: "b", all_characters: false, character_ids: ["other"] }),
        ability({ id: "c", who: "dm" }),
      ],
      "char",
      false,
    );
    expect(slots).toEqual({});
    expect(abilitiesBySlot([ability({ who: "dm" })], "char", true).bonus).toHaveLength(
      1,
    );
  });
});
