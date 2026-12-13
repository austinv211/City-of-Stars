import { describe, expect, it } from "vitest";
import { emptyCharacter, type BuiltEffect } from "@/lib/ruleset/engine";
import {
  checkBonus,
  sheetEffects,
  spellDamageBonus,
  weaponEffects,
  type SheetEffects,
} from "./sheetEffects";

/** What the sheet makes of a build's effect grants (plan feature-choices, R13). */

const build = (...effects: Omit<BuiltEffect, "scope">[]) => ({
  ...emptyCharacter(),
  effects: effects.map((e) => ({ scope: "x", ...e })),
});
const mods = {
  strength: 3,
  dexterity: 2,
  constitution: 1,
  intelligence: 0,
  wisdom: 4,
  charisma: -1,
};

describe("sheetEffects", () => {
  it("R13: Defense adds to armored AC and Medium Armor Master raises the Dex cap", () => {
    const fx = sheetEffects(
      build(
        { kind: "ac", amount: 1, when: "armored", source: "Feat: Defense" },
        { kind: "armor-dex-cap", amount: 3, armor: "medium", source: "Feat: MAM" },
      ),
    );
    expect(fx.armoredAc).toBe(1);
    expect(fx.armorDexCap).toEqual({ medium: 3 });
  });

  it("R13: Alert adds its amount to initiative", () => {
    expect(
      sheetEffects(build({ kind: "initiative", amount: 3, source: "Feat: Alert" }))
        .initiative,
    ).toBe(3);
  });

  it("R13: Thaumaturge adds Wisdom (min +1) to Arcana and Religion only", () => {
    const fx = sheetEffects(
      build({
        kind: "check",
        ability: "wisdom",
        skills: ["arcana", "religion"],
        min: 1,
        source: "Thaumaturge",
      }),
    );
    expect(checkBonus(fx, "arcana", mods)).toBe(4);
    expect(checkBonus(fx, "religion", { ...mods, wisdom: -1 })).toBe(1);
    expect(checkBonus(fx, "history", mods)).toBe(0);
  });
});

describe("sheetEffects: attacks and spells", () => {
  it("R13: weapon effects follow the weapon's tags", () => {
    const fx: SheetEffects = sheetEffects(
      build(
        { kind: "attack", amount: 2, weapons: ["ranged"], source: "Feat: Archery" },
        {
          kind: "damage",
          amount: 2,
          weapons: ["one-handed-melee"],
          source: "Feat: Dueling",
        },
        {
          kind: "damage",
          amount: 2,
          weapons: ["thrown"],
          source: "Feat: Thrown Weapon Fighting",
        },
        {
          kind: "attack-rider",
          die: "1d8",
          damageType: "Radiant",
          source: "Divine Strike",
        },
        {
          kind: "attack-rider",
          die: "2d8",
          damageType: "Radiant",
          source: "Divine Strike",
        },
      ),
    );
    const longsword = weaponEffects(fx, ["martial", "melee", "versatile"]);
    expect(longsword).toMatchObject({ attack: 0, damage: 2 });
    expect(longsword.notes).toEqual(["+2d8 Radiant once per turn (Divine Strike)"]);

    const greatsword = weaponEffects(fx, ["martial", "melee", "heavy", "two-handed"]);
    expect(greatsword.damage).toBe(0);

    const longbow = weaponEffects(fx, ["martial", "ranged", "heavy", "two-handed"]);
    expect(longbow.attack).toBe(2);

    // A dagger is a melee weapon you can throw: +2 only when thrown.
    const dagger = weaponEffects(fx, ["simple", "melee", "light", "finesse", "thrown"]);
    expect(dagger.damage).toBe(2);
    expect(dagger.notes).toContain("+2 damage when thrown (Thrown Weapon Fighting)");
  });

  it("R13: spell damage bonuses match by spell, class cantrip or damage type", () => {
    const fx = sheetEffects(
      build(
        {
          kind: "spell-damage",
          ability: "charisma",
          spells: ["eldritch-blast"],
          source: "Agonizing Blast",
        },
        {
          kind: "spell-damage",
          ability: "wisdom",
          classCantrips: "cleric",
          source: "Potent Spellcasting",
        },
        {
          kind: "spell-damage",
          ability: "charisma",
          damageType: "fire",
          source: "Elemental Affinity",
        },
      ),
    );
    const m = { ...mods, charisma: 3 };
    expect(
      spellDamageBonus(
        fx,
        { key: "eldritch-blast", level: 0, classes: ["warlock"], damageType: "force" },
        m,
      ),
    ).toBe(3);
    expect(
      spellDamageBonus(
        fx,
        { key: "sacred-flame", level: 0, classes: ["cleric"], damageType: "radiant" },
        m,
      ),
    ).toBe(4);
    expect(
      spellDamageBonus(
        fx,
        { key: "fireball", level: 3, classes: ["wizard"], damageType: "fire" },
        m,
      ),
    ).toBe(3);
    expect(
      spellDamageBonus(
        fx,
        { key: "sacred-flame", level: 0, classes: ["cleric"], damageType: "radiant" },
        { ...m, wisdom: 0 },
      ),
    ).toBe(0);
  });

  it("R13: senses without a sheet column are listed from the build", () => {
    const built = {
      ...emptyCharacter(),
      senses: { telepathy: 60, "devils-sight": 120, darkvision: 60 },
    };
    expect(sheetEffects(built).extraSenses).toEqual([
      { label: "Devil's Sight", feet: 120 },
      { label: "Telepathy", feet: 60 },
    ]);
  });
});
