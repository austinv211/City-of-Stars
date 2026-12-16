import { describe, expect, it } from "vitest";
import { loadRulesetFromDisk } from "@/lib/ruleset/disk";
import { indexContent } from "@/lib/ruleset/engine";
import type { CharacterWithScores } from "../types/character.types";
import { finalAbilityScores } from "../types/character.types";
import { formAttacks, inForm, shapeShiftUpdate, transformed } from "./shapeShift";

/** Shape-shifted sheets (plan choices-follow-ups R2; decision 0020). */

const ruleset = indexContent(loadRulesetFromDisk("dnd-2024").content);
const wolf = ruleset.get("monster", "wolf");
if (!wolf) throw new Error("no wolf");

const druid = {
  id: "d1",
  level: 3,
  ac: 14,
  speed: 30,
  climb_speed: 0,
  swim_speed: 0,
  fly_speed: 0,
  burrow_speed: 0,
  size: "Small",
  hp_max: 24,
  hp_current: 20,
  hp_temp: 0,
  wild_shape: "wolf",
  ability_scores: {
    strength: 8,
    dexterity: 12,
    constitution: 13,
    intelligence: 10,
    wisdom: 15,
    charisma: 10,
    // +2 Wisdom, +1 Constitution from the background.
    background_bonus_primary: "wisdom",
    background_bonus_secondary: "constitution",
  },
} as unknown as CharacterWithScores;

const final = (c: CharacterWithScores) => {
  const s = c.ability_scores;
  if (!s) throw new Error("no scores");
  return finalAbilityScores(
    s,
    s.background_bonus_primary,
    s.background_bonus_secondary,
  );
};

describe("transformed", () => {
  const as = (kind: string, form: string) =>
    ({
      ...druid,
      transformation: { kind, form, started_at: "", by: null },
    }) as unknown as CharacterWithScores;

  it("Wild Forms R6: Wild Shape and a full ultimate form both take a stat block", () => {
    expect(transformed(as("wild_shape", "wolf"))).toEqual({
      kind: "wild_shape",
      statBlock: "wolf",
      noSpells: true,
    });
    expect(transformed(as("ultimate", "owlbear"))).toEqual({
      kind: "ultimate",
      statBlock: "owlbear",
      noSpells: true,
    });
  });

  it("Wild Forms R6: a hybrid keeps the character's numbers and can't cast", () => {
    expect(transformed(as("ultimate", "hybrid:giant-spider"))).toEqual({
      kind: "ultimate",
      statBlock: null,
      noSpells: true,
    });
  });

  it("Wild Forms R7: Polymorph takes the Beast's stat block and blocks spells", () => {
    expect(transformed(as("polymorph", "giant-toad"))).toEqual({
      kind: "polymorph",
      statBlock: "giant-toad",
      noSpells: true,
    });
  });

  it("Wild Forms R7: a disguise changes no numbers", () => {
    expect(transformed(as("disguise", "Old Wen"))).toBeNull();
  });

  it("Wild Forms R6: as themselves, nothing changes", () => {
    expect(transformed({ ...druid, transformation: null })).toBeNull();
  });
});

describe("inForm", () => {
  const shifted = inForm(druid, wolf);

  it("R2: takes the form's AC, speeds, size and physical scores", () => {
    expect(shifted).toMatchObject({ ac: 12, speed: 40, size: "Medium" });
    expect(final(shifted)).toMatchObject({
      strength: 14,
      dexterity: 15,
      constitution: 12,
    });
  });

  it("R2: keeps the Druid's HP and mental scores", () => {
    expect(shifted).toMatchObject({ hp_max: 24, hp_current: 20 });
    expect(final(shifted)).toMatchObject({
      intelligence: final(druid).intelligence,
      wisdom: final(druid).wisdom,
      charisma: final(druid).charisma,
    });
  });
});

describe("formAttacks", () => {
  it("R2: the form's attacks come from its stat block", () => {
    expect(formAttacks(wolf, "d1")).toEqual([
      expect.objectContaining({
        name: "Bite (Wolf)",
        attack_modifier: 4,
        dice_count: 1,
        dice_sides: 6,
        damage_modifier: 2,
        damage_type: "Piercing",
      }),
    ]);
  });
});

describe("shapeShiftUpdate", () => {
  const at = "2026-12-15T20:00:00.000Z";

  it("R1c: Temporary HP equal to the Druid level, never lowering what's there", () => {
    expect(shapeShiftUpdate(druid, "wolf", 3, "u1", at).hp_temp).toBe(3);
    expect(
      shapeShiftUpdate({ ...druid, hp_temp: 7 }, "wolf", 3, "u1", at).hp_temp,
    ).toBe(7);
  });

  it("R1f: the form is stored as a wild_shape transformation", () => {
    expect(shapeShiftUpdate(druid, "wolf", 3, "u1", at).transformation).toEqual({
      kind: "wild_shape",
      form: "wolf",
      started_at: at,
      by: "u1",
    });
  });
});

describe("inForm under Polymorph", () => {
  const polymorphed = inForm(
    {
      ...druid,
      transformation: { kind: "polymorph", form: "wolf", started_at: "", by: null },
    } as CharacterWithScores,
    wolf,
  );

  it("Wild Forms R7: all six ability scores are the Beast's", () => {
    expect(final(polymorphed)).toMatchObject({
      strength: wolf.scores.strength,
      dexterity: wolf.scores.dexterity,
      constitution: wolf.scores.constitution,
      intelligence: wolf.scores.intelligence,
      wisdom: wolf.scores.wisdom,
      charisma: wolf.scores.charisma,
    });
  });

  it("Wild Forms R7: the target keeps their own HP", () => {
    expect(polymorphed).toMatchObject({ hp_max: 24, hp_current: 20 });
  });
});
