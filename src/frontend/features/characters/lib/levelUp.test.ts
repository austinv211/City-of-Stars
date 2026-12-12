import { describe, expect, it } from "vitest";
import { loadRulesetFromDisk } from "@/lib/ruleset/disk";
import { indexContent } from "@/lib/ruleset/engine";
import type { Build } from "@/lib/ruleset/build";
import {
  abilityGains,
  hpGain,
  levelUpBuilds,
  needsSubclass,
  newChoices,
} from "./levelUp";

/** Levelling a stored or legacy build one level with the rules engine (R3). */

const ruleset = indexContent(loadRulesetFromDisk("dnd-2024").content);

const fighter = (level: number, subclass: string | null = null): Build => ({
  ruleset: "dnd-2024",
  selection: {
    species: "human",
    background: "soldier",
    class: "fighter",
    subclass,
    level,
    backgroundAbilities: { strength: 2, constitution: 1 },
    baseScores: {
      strength: 15,
      dexterity: 13,
      constitution: 14,
      intelligence: 8,
      wisdom: 12,
      charisma: 10,
    },
  },
  decisions: {},
});

describe("levelUpBuilds", () => {
  it("R3: only the choices new at the target level count, not old ones still open", () => {
    const { before, after } = levelUpBuilds(ruleset, fighter(3, "champion"), null, {});
    const paths = newChoices(before, after).map((c) => c.path);
    expect(paths).toContain("class:fighter/asi-4");
    expect(paths).not.toContain("class:fighter/fighting-style");
  });

  it("R3: level 3 asks for a subclass, and picking one brings its features", () => {
    expect(needsSubclass(ruleset, fighter(2))).toBe(true);
    expect(needsSubclass(ruleset, fighter(1))).toBe(false);
    expect(needsSubclass(ruleset, fighter(3, "champion"))).toBe(false);

    const { after } = levelUpBuilds(ruleset, fighter(2), "champion", {});
    expect(after.features.map((f) => f.name)).toContain("Improved Critical");
  });

  it("R3: the ASI feat's increases are what the level adds to the scores", () => {
    const { before, after } = levelUpBuilds(ruleset, fighter(3, "champion"), null, {
      "class:fighter/asi-4": ["ability-score-improvement"],
      "class:fighter/asi-4:ability-score-improvement/increase": [
        "strength",
        "strength",
      ],
    });
    expect(abilityGains(before, after, { strength: 17 }, 4)).toEqual({ strength: 2 });
    // The 20 cap: 19 Strength only goes up by one.
    expect(abilityGains(before, after, { strength: 19 }, 4)).toEqual({ strength: 1 });
  });
});

describe("hpGain", () => {
  it("R3: the die or average, plus Constitution, never below 1", () => {
    expect(
      hpGain({ hitDie: 10, roll: null, oldLevel: 3, conBefore: 14, conAfter: 14 }),
    ).toBe(8);
    expect(
      hpGain({ hitDie: 10, roll: 1, oldLevel: 3, conBefore: 3, conAfter: 3 }),
    ).toBe(1);
  });

  it("R3: a higher Constitution modifier or Tough also counts for the levels already had", () => {
    expect(
      hpGain({ hitDie: 10, roll: null, oldLevel: 3, conBefore: 15, conAfter: 16 }),
    ).toBe(6 + 3 + 3);
    expect(
      hpGain({
        hitDie: 10,
        roll: null,
        oldLevel: 3,
        conBefore: 14,
        conAfter: 14,
        perLevelBefore: 0,
        perLevelAfter: 2,
      }),
    ).toBe(8 + 2 + 6);
  });
});
