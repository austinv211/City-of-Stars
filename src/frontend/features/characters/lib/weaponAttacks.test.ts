import { describe, expect, it } from "vitest";
import { loadRulesetFromDisk } from "@/lib/ruleset/disk";
import { buildCharacter, emptyCharacter, indexContent } from "@/lib/ruleset/engine";
import { sheetEffects } from "./sheetEffects";
import {
  asCharacterAttack,
  pactWeaponItems,
  weaponAttacks,
  withWeaponAttacks,
  type Wielder,
} from "./weaponAttacks";

const ruleset = indexContent(loadRulesetFromDisk("dnd-2024").content);
const weapons = ruleset.all("weapon");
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

/** Follow-ups R3 (decision 0021): the pact weapon. */
describe("the pact weapon", () => {
  const warlock = (invocations: string[]) =>
    sheetEffects(
      buildCharacter(
        ruleset,
        {
          species: "human",
          background: "sage",
          class: "warlock",
          subclass: null,
          level: 9,
          backgroundAbilities: {},
        },
        Object.fromEntries(
          ["invocation-1-1", "invocation-2-1", "invocation-2-2"]
            .slice(0, invocations.length)
            .map((id, i) => [`class:warlock/${id}`, [invocations[i]]]),
        ),
      ),
    );
  const blade = (invocations: string[], pact = true) =>
    weaponAttacks([{ item_name: "Longsword", is_pact_weapon: pact }], weapons, {
      ...fighter,
      strMod: 0,
      chaMod: 4,
      proficiencyBonus: 4,
      proficiencies: [],
      effects: warlock(invocations),
    })[0];

  it("R3: is proficient and uses CHA for attack and damage", () => {
    expect(blade(["pact-of-the-blade"])).toMatchObject({
      proficient: true,
      bonus: 8,
      damageMod: 4,
    });
    expect(blade(["pact-of-the-blade"]).notes).toContain(
      "Can deal Necrotic, Psychic or Radiant damage (Pact of the Blade)",
    );
  });

  it("R3: Lifedrinker and Thirsting Blade show on the pact weapon only", () => {
    const all = ["pact-of-the-blade", "lifedrinker", "thirsting-blade"];
    expect(blade(all).notes).toEqual(
      expect.arrayContaining([
        "+1d6 Necrotic, Psychic or Radiant once per turn (Lifedrinker)",
        "Attack twice with the Attack action (Thirsting Blade)",
      ]),
    );
    expect(blade(all, false)).toMatchObject({ proficient: false, bonus: 0, notes: [] });
  });

  it("R3: only melee weapons are offered as the pact weapon, and only with the pact", () => {
    const items = [
      { id: "a", item_name: "Longsword" },
      { id: "b", item_name: "Longbow" },
      { id: "c", item_name: "Rope" },
    ];
    expect(pactWeaponItems(items, weapons, warlock(["pact-of-the-blade"]))).toEqual(
      new Set(["a"]),
    );
    expect(pactWeaponItems(items, weapons, warlock([]))).toBeNull();
  });

  it("R3: without Pact of the Blade the flag does nothing", () => {
    expect(blade([])).toMatchObject({ proficient: false, bonus: 0, notes: [] });
  });
});
