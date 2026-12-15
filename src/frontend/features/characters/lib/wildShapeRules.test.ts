import { describe, expect, it } from "vitest";
import {
  durationHours,
  formEnds,
  knownFormKeys,
  shortRestUses,
  whyCantShift,
} from "./wildShapeRules";

/** 2024 Wild Shape's rules (plan wild-forms-addon R1; decisions 0053, 0054). */

const free = { usesLeft: 2, encounter: null, conditions: [], hp: 10 };

describe("whyCantShift", () => {
  it("R1a: outside an encounter, a Druid with uses left can shift", () => {
    expect(whyCantShift(free)).toBeNull();
  });

  it("R1a: in an encounter, it takes the Bonus Action on your own turn", () => {
    const turn = { myTurn: true, bonusUsed: false };
    expect(whyCantShift({ ...free, encounter: turn })).toBeNull();
    expect(whyCantShift({ ...free, encounter: { ...turn, bonusUsed: true } })).toBe(
      "Your Bonus Action is spent this turn.",
    );
    expect(whyCantShift({ ...free, encounter: { ...turn, myTurn: false } })).toBe(
      "Wait for your turn: Wild Shape takes a Bonus Action.",
    );
  });

  it("R1e: with no uses left, the button says so", () => {
    expect(whyCantShift({ ...free, usesLeft: 0 })).toBe("No Wild Shape uses left.");
  });

  it("R1b: an Incapacitated or downed Druid can't shift", () => {
    expect(whyCantShift({ ...free, conditions: ["Stunned"] })).toBe(
      "You can't shape-shift while Stunned.",
    );
    expect(whyCantShift({ ...free, hp: 0 })).toBe("You can't shape-shift at 0 HP.");
  });
});

describe("durationHours", () => {
  it("R1b: half the Druid level, rounded down", () => {
    expect(durationHours(2)).toBe(1);
    expect(durationHours(5)).toBe(2);
    expect(durationHours(20)).toBe(10);
  });
});

describe("formEnds", () => {
  it("R1b: Incapacitated, a condition that includes it, or 0 HP ends the form", () => {
    expect(formEnds([], 5)).toBe(false);
    expect(formEnds(["Poisoned", "Prone"], 5)).toBe(false);
    for (const c of [
      "Incapacitated",
      "Paralyzed",
      "Petrified",
      "Stunned",
      "Unconscious",
    ])
      expect(formEnds([c], 5)).toBe(true);
    expect(formEnds([], 0)).toBe(true);
  });
});

describe("shortRestUses", () => {
  it("R1e: a Short Rest gives back one use, never past the most", () => {
    expect(shortRestUses(0, 2)).toBe(1);
    expect(shortRestUses(1, 2)).toBe(2);
    expect(shortRestUses(2, 2)).toBe(2);
  });
});

describe("knownFormKeys", () => {
  it("R1a: every level's form picks, without repeats", () => {
    expect(
      knownFormKeys({
        decisions: {
          "class:druid/wild-shape-forms-2": ["wolf", "rat"],
          "class:druid/wild-shape-forms-4": ["wolf", "ape"],
          "class:druid/skills": ["nature"],
        },
      }),
    ).toEqual(["wolf", "rat", "ape"]);
    expect(knownFormKeys(null)).toEqual([]);
  });
});
