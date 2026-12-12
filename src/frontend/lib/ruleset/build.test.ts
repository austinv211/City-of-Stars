import { describe, expect, it } from "vitest";
import { legacyBuild, parseBuild, withDecision } from "./build";
import { ruleset } from "./engine.test-helpers";

const legacy = {
  species: "Elf",
  background: "Criminal",
  class: "Rogue",
  subclass: null,
  level: 2,
  backgroundBonusPrimary: "dexterity",
  backgroundBonusSecondary: "intelligence",
};

describe("legacyBuild", () => {
  it("R6: reads a pre-engine character's names and +2/+1 into a build", () => {
    expect(legacyBuild(ruleset, legacy)?.selection).toMatchObject({
      species: "elf",
      background: "criminal",
      class: "rogue",
      level: 2,
      backgroundAbilities: { dexterity: 2, intelligence: 1 },
    });
  });

  it("R6: has nothing to offer a homebrew character the rules don't know", () => {
    expect(legacyBuild(ruleset, { ...legacy, species: "Kenku" })).toBeNull();
  });
});

describe("stored builds", () => {
  it("R6: a malformed build is treated as legacy rather than crashing the sheet", () => {
    expect(parseBuild({ ruleset: "dnd-2024" })).toBeNull();
    expect(parseBuild(null)).toBeNull();
  });

  it("R2: clearing a choice's picks removes its decision", () => {
    const d = withDecision({ a: ["x"] }, "b", ["y"]);
    expect(d).toEqual({ a: ["x"], b: ["y"] });
    expect(withDecision(d, "a", [])).toEqual({ b: ["y"] });
  });
});
