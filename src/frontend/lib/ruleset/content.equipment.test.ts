import { describe, expect, it } from "vitest";
import { loadRulesetFromDisk } from "./disk";
import { indexContent } from "./engine";

const { content } = loadRulesetFromDisk("dnd-2024");
const ruleset = indexContent(content);

describe("2024 SRD equipment content", () => {
  it("R1: every weapon has its damage dice and type", () => {
    const weapons = ruleset.all("weapon");
    expect(weapons.length).toBeGreaterThanOrEqual(38);
    for (const w of weapons) {
      expect(w.damage.dice, w.name).toMatch(/^\d+d\d+$|^1$/);
      expect(w.damage.type, w.name).toMatch(/^[a-z]+$/);
    }
  });

  it("R1: 2024 stats where they differ from 2014 (Trident d8, versatile d10)", () => {
    const trident = ruleset.get("weapon", "trident");
    expect(trident).toMatchObject({
      damage: { dice: "1d8", type: "piercing" },
      versatile: "1d10",
      range: { normal: 20, long: 60 },
      mastery: "Topple",
    });
    expect(ruleset.get("weapon", "longbow")?.range).toEqual({ normal: 150, long: 600 });
    expect(ruleset.get("weapon", "rapier")?.tags).toContain("finesse");
  });

  it("R4: every armor has its AC rule; Chain Mail needs Str 13", () => {
    expect(ruleset.all("armor")).toHaveLength(13);
    expect(ruleset.get("armor", "chain-mail")).toMatchObject({
      category: "heavy",
      baseAc: 16,
      addDex: false,
      strength: 13,
      stealthDisadvantage: true,
    });
    expect(ruleset.get("armor", "scale-mail")).toMatchObject({
      baseAc: 14,
      addDex: true,
      maxDex: 2,
    });
    expect(ruleset.get("armor", "shield")).toMatchObject({
      category: "shield",
      baseAc: 2,
    });
  });

  it("R4: adventuring gear and packs, with what a pack holds", () => {
    const gear = ruleset.all("gear");
    expect(gear.length).toBeGreaterThan(80);
    expect(ruleset.get("gear", "burglars-pack")?.contents).toContain("Crowbar");
    expect(ruleset.get("gear", "rope")?.cost).toBe("1 GP");
  });
});
