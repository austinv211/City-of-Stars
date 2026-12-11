import { describe, expect, it } from "vitest";
import { loadRulesetFromDisk } from "@/lib/ruleset/disk";
import { indexContent } from "@/lib/ruleset/engine";
import { weaponAttacks, type Wielder } from "./weaponAttacks";

const weapons = indexContent(loadRulesetFromDisk("dnd-2024").content).all("weapon");
const fighter: Wielder = {
  strMod: 3,
  dexMod: 1,
  proficiencyBonus: 2,
  proficiencies: ["Simple Weapons", "Martial Weapons"],
  masteries: new Set(["greatsword"]),
  rangedAttackBonus: 0,
};
const rows = (names: string[], w: Partial<Wielder> = {}) =>
  weaponAttacks(
    names.map((item_name) => ({ item_name })),
    weapons,
    { ...fighter, ...w },
  );

describe("weaponAttacks", () => {
  it("R2: a melee weapon uses STR plus proficiency, with its mastery if held", () => {
    expect(rows(["Greatsword"])[0]).toMatchObject({
      name: "Greatsword",
      bonus: 5,
      dice: "2d6",
      damageMod: 3,
      damageType: "slashing",
      mastery: "Graze",
    });
  });

  it("R2: no mastery shown without it; versatile die and thrown range kept", () => {
    expect(rows(["Trident"])[0]).toMatchObject({
      dice: "1d8",
      versatile: "1d10",
      range: { normal: 20, long: 60 },
    });
    expect(rows(["Trident"])[0].mastery).toBeUndefined();
  });

  it("R2: finesse takes the better of STR and DEX; ranged uses DEX", () => {
    expect(rows(["Rapier"], { strMod: 0, dexMod: 4 })[0]).toMatchObject({
      bonus: 6,
      damageMod: 4,
    });
    expect(rows(["Longbow"])[0]).toMatchObject({ bonus: 3, damageMod: 1 });
  });

  it("R2: thrown melee weapons keep STR", () => {
    expect(rows(["Javelin"], { strMod: 3, dexMod: 4 })[0]).toMatchObject({
      bonus: 5,
      damageMod: 3,
    });
  });

  it("R2: no proficiency bonus without proficiency; Rogue tag proficiencies count", () => {
    expect(rows(["Longsword"], { proficiencies: ["Simple Weapons"] })[0].bonus).toBe(3);
    const rogue = {
      proficiencies: ["Simple Weapons", "martial-finesse", "martial-light"],
    };
    expect(
      rows(["Rapier", "Scimitar", "Longsword"], rogue).map((r) => r.proficient),
    ).toEqual([true, true, false]);
  });

  it("R2: Archery adds 2 to ranged attacks only", () => {
    const [bow, sword] = rows(["Longbow", "Longsword"], { rangedAttackBonus: 2 });
    expect(bow.bonus).toBe(5);
    expect(sword.bonus).toBe(5);
  });

  it("R2: matches inventory names loosely, once per weapon, ignoring non-weapons", () => {
    expect(
      rows(["javelins", "Javelin", "Rope", "Gold Pieces"]).map((r) => r.name),
    ).toEqual(["Javelin"]);
  });
});
