import { describe, expect, it } from "vitest";
import { hybridLimbs, PRESETS, presetForm } from "./presets";

/** Ultimate presets (plan wild-forms-addon R6; decisions 0059, 0061). */

describe("presetForm", () => {
  it("R6: the young dragon grows from a wyrmling at Druid level 11", () => {
    expect(presetForm("young-dragon", 10)).toBe("green-dragon-wyrmling");
    expect(presetForm("young-dragon", 11)).toBe("young-green-dragon");
  });

  it("R6: the owlbear is a full form; the spider is a hybrid", () => {
    expect(presetForm("owlbear", 5)).toBe("owlbear");
    expect(presetForm("giant-spider", 5)).toBe("hybrid:giant-spider");
  });

  it("R6: the three presets the developer chose, in order", () => {
    expect(PRESETS.map((p) => p.id)).toEqual([
      "young-dragon",
      "giant-spider",
      "owlbear",
    ]);
  });
});

describe("hybridLimbs", () => {
  it("R6: the spider's limbs use the character's Wisdom and proficiency", () => {
    const limbs = hybridLimbs({ walkSpeed: 30, wisdomMod: 3, proficiency: 3 });
    expect(limbs.climb).toBe(30);
    expect(limbs.traits.map((t) => t.name)).toEqual(["Spider Climb", "Web Walker"]);
    expect(limbs.bite).toEqual({ toHit: 6, damage: "1d8+3 piercing plus 2d6 poison" });
    expect(limbs.web).toEqual({ dc: 14, recharge: "5–6" });
  });

  it("R6: a negative Wisdom shows as a minus in the damage", () => {
    expect(
      hybridLimbs({ walkSpeed: 25, wisdomMod: -1, proficiency: 2 }).bite.damage,
    ).toBe("1d8-1 piercing plus 2d6 poison");
  });
});
