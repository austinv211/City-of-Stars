import { describe, expect, it } from "vitest";
import { cantripAttacks } from "./cantripAttacks";

/** Decision 0005 (R5): damage cantrips show in Attacks, from the Spells list. */

const spell = (name: string, over: Record<string, unknown> = {}) => ({
  name,
  level: 0,
  damage_dice: null as string | null,
  damage_type: null as string | null,
  attack_type: null as string | null,
  ...over,
});

const fireBolt = spell("Fire Bolt", {
  damage_dice: "1d10",
  damage_type: "fire",
  attack_type: "ranged",
});
const sacredFlame = spell("Sacred Flame", {
  damage_dice: "1d8",
  damage_type: "radiant",
  attack_type: "dexterity save",
});

describe("cantripAttacks", () => {
  it("R5: a damage cantrip becomes an attack; a utility one or a levelled spell doesn't", () => {
    const rows = cantripAttacks(
      [fireBolt, spell("Light"), { ...fireBolt, name: "Scorching Ray", level: 2 }],
      { level: 1, spellMod: 3, proficiencyBonus: 2 },
    );
    expect(rows).toEqual([
      {
        name: "Fire Bolt",
        kind: "attack",
        bonus: 5,
        dice: "1d10",
        damageMod: 0,
        damageType: "fire",
        saveAbility: null,
        dc: null,
        notes: [],
      },
    ]);
  });

  it("R5: save cantrips give a DC, and dice scale at 5, 11 and 17", () => {
    const at = (level: number) =>
      cantripAttacks([sacredFlame], { level, spellMod: 3, proficiencyBonus: 2 })[0];
    expect(at(1)).toMatchObject({
      kind: "save",
      dc: 13,
      saveAbility: "dexterity",
      dice: "1d8",
    });
    expect(at(5).dice).toBe("2d8");
    expect(at(11).dice).toBe("3d8");
    expect(at(17).dice).toBe("4d8");
  });

  it("R13: a cantrip can use its own casting ability, damage bonus and range", () => {
    const [row] = cantripAttacks([fireBolt], {
      level: 5,
      spellMod: 1,
      proficiencyBonus: 3,
      modFor: (name) => (name === "Fire Bolt" ? 4 : undefined),
      damageBonus: () => 4,
      notesFor: () => ["Range +150 ft (Eldritch Spear)"],
    });
    expect(row).toMatchObject({
      bonus: 7,
      dice: "2d10",
      damageMod: 4,
      notes: ["Range +150 ft (Eldritch Spear)"],
    });
  });
});
