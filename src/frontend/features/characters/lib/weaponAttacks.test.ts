import { describe, expect, it } from "vitest";
import { loadRulesetFromDisk } from "@/lib/ruleset/disk";
import { emptyCharacter, indexContent } from "@/lib/ruleset/engine";
import { sheetEffects } from "./sheetEffects";
import {
  asCharacterAttack,
  weaponAttacks,
  withWeaponAttacks,
  type Wielder,
} from "./weaponAttacks";

const weapons = indexContent(loadRulesetFromDisk("dnd-2024").content).all("weapon");
const fighter: Wielder = {
  strMod: 3,
  dexMod: 1,
  proficiencyBonus: 2,
  proficiencies: ["Simple Weapons", "Martial Weapons"],
  masteries: new Set(["greatsword"]),
  effects: sheetEffects(emptyCharacter()),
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
    const archery = sheetEffects({
      ...emptyCharacter(),
      effects: [
        {
          kind: "attack",
          amount: 2,
          weapons: ["ranged"],
          source: "Feat: Archery",
          scope: "x",
        },
      ],
    });
    const [bow, sword] = rows(["Longbow", "Longsword"], { effects: archery });
    expect(bow.bonus).toBe(5);
    expect(sword.bonus).toBe(5);
  });

  it("R2: matches inventory names loosely, once per weapon, ignoring non-weapons", () => {
    expect(
      rows(["javelins", "Javelin", "Rope", "Gold Pieces"]).map((r) => r.name),
    ).toEqual(["Javelin"]);
  });
});

describe("as sheet attacks", () => {
  it("R2: a live row becomes a read-only attack the encounter can roll", () => {
    const [row] = rows(["Trident"]);
    expect(asCharacterAttack(row, "c1")).toMatchObject({
      id: "weapon:trident",
      character_id: "c1",
      name: "Trident",
      attack_modifier: 5,
      dice_count: 1,
      dice_sides: 8,
      damage_modifier: 3,
      damage_type: "piercing",
      is_thrown: true,
      is_ranged: false,
      versatile_sides: 10,
      derived: true,
    });
  });

  it("R2: a stored attack with a live row's name is hidden, others kept", () => {
    const live = rows(["Longsword"]).map((r) => asCharacterAttack(r, "c1"));
    const stored = [
      { ...live[0], id: "s1", derived: false, name: "longsword" },
      { ...live[0], id: "s2", derived: false, name: "Unarmed Strike" },
    ];
    expect(withWeaponAttacks(stored, live).map((a) => a.id)).toEqual([
      "weapon:longsword",
      "s2",
    ]);
  });

  it("R13: Unarmed Fighting adds an Unarmed Strike row with its die", () => {
    const effects = sheetEffects({
      ...emptyCharacter(),
      effects: [
        {
          kind: "unarmed-die",
          die: "1d6",
          dieFree: "1d8",
          source: "Feat: Unarmed Fighting",
          scope: "x",
        },
      ],
    });
    const [strike] = rows([], { effects });
    expect(strike).toMatchObject({
      name: "Unarmed Strike",
      bonus: 5,
      dice: "1d6",
      damageMod: 3,
      damageType: "Bludgeoning",
      notes: ["1d8 with no weapon or Shield in hand"],
    });
    expect(rows([])).toEqual([]);
  });
});
