import { describe, expect, it } from "vitest";
import type { ArmorItem } from "./armorClass";
import type { AbilityScores } from "../types/character.types";
import { startingArmor } from "./armorClass";

const armor = (
  name: string,
  category: ArmorItem["category"],
  baseAc: number,
  addDex: boolean,
  maxDex: number | null,
): ArmorItem => ({
  name,
  category,
  baseAc,
  addDex,
  maxDex,
  strength: 0,
  stealthDisadvantage: false,
});
const TABLE = [
  armor("Chain Mail", "heavy", 16, false, null),
  armor("Leather Armor", "light", 11, true, null),
  armor("Shield", "shield", 2, false, null),
  armor("Scale Mail", "medium", 14, true, 2),
];
const scores = (dex: number, con = 10, wis = 10): AbilityScores => ({
  strength: 15,
  dexterity: dex,
  constitution: con,
  intelligence: 10,
  wisdom: wis,
  charisma: 10,
});

describe("startingArmor", () => {
  it("R1: a Fighter starts wearing Chain Mail and a Shield, AC 18", () => {
    const r = startingArmor(
      ["Chain Mail", "Shield", "Greatsword", "Gold Pieces"],
      TABLE,
      scores(14),
      "fighter",
    );
    expect(r.equipped).toEqual(["Chain Mail", "Shield"]);
    expect(r.ac).toBe(18);
  });

  it("R1: light armor adds the Dexterity modifier", () => {
    expect(startingArmor(["Leather Armor"], TABLE, scores(16), "rogue").ac).toBe(14);
  });

  it("R1: a Barbarian with no armor gets Unarmored Defense", () => {
    const r = startingArmor(["Greataxe"], TABLE, scores(14, 16), "barbarian");
    expect(r.equipped).toEqual([]);
    expect(r.ac).toBe(15);
  });

  it("R1: a Monk with no armor adds Wisdom", () => {
    expect(startingArmor([], TABLE, scores(16, 10, 14), "monk").ac).toBe(15);
  });

  it("R1: the Defense fighting style adds 1 while wearing armor, not without", () => {
    const fx = { armoredAc: 1, armorDexCap: {} };
    expect(startingArmor(["Chain Mail"], TABLE, scores(10), "fighter", fx).ac).toBe(17);
    expect(startingArmor(["Shield"], TABLE, scores(10), "fighter", fx).ac).toBe(12);
  });

  it("R13: Medium Armor Master lets medium armor take up to +3 Dex", () => {
    const fx = { armoredAc: 0, armorDexCap: { medium: 3 } };
    expect(startingArmor(["Scale Mail"], TABLE, scores(16), "fighter").ac).toBe(16);
    expect(startingArmor(["Scale Mail"], TABLE, scores(16), "fighter", fx).ac).toBe(17);
  });
});
