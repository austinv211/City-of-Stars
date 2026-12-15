import { describe, expect, it } from "vitest";
import { ROLL_SKILLS, aOrAn, outcome, rollLabel } from "@/core/lib/rollRequests";
import { SKILLS } from "../data/dnd2024.constants";
import { answerPlan, checkFace } from "./rollAnswer";
import type { CheckModifiers } from "./checkModifiers";

const checks = {
  abilities: {
    strength: 3,
    dexterity: 1,
    constitution: 2,
    intelligence: 0,
    wisdom: -1,
    charisma: 4,
  },
  saves: {
    strength: { mod: 5, proficient: true },
    dexterity: { mod: 1, proficient: false },
    constitution: { mod: 4, proficient: true },
    intelligence: { mod: 0, proficient: false },
    wisdom: { mod: -1, proficient: false },
    charisma: { mod: 4, proficient: false },
  },
  skills: [
    { name: "Perception", ability: "wisdom", mod: 1, proficiency: "proficient" },
  ],
} as CheckModifiers;

const req = (kind: string, over: Record<string, string | null> = {}) => ({
  kind,
  ability: null,
  skill: null,
  dice: null,
  ...over,
});

describe("rollLabel and outcome", () => {
  it("R20: says what is asked for in words", () => {
    expect(rollLabel(req("save", { ability: "wisdom" }))).toBe("Wisdom saving throw");
    expect(rollLabel(req("check", { ability: "strength" }))).toBe("Strength check");
    expect(rollLabel(req("skill", { skill: "Perception" }))).toBe("Perception check");
    expect(rollLabel(req("custom", { dice: " 2d6+1 " }))).toBe("2d6+1 roll");
  });

  it("R21: reads as English before a vowel", () => {
    expect(aOrAn("Insight check")).toBe("an Insight check");
    expect(aOrAn("Wisdom saving throw")).toBe("a Wisdom saving throw");
    expect(aOrAn("1d8 roll")).toBe("a 1d8 roll");
  });

  it("R23: meets the DC to pass; no DC, no verdict", () => {
    expect(outcome(15, 15)).toBe("pass");
    expect(outcome(14, 15)).toBe("fail");
    expect(outcome(14, null)).toBeNull();
  });

  it("R20: the DM's skill list is the sheet's", () => {
    expect([...ROLL_SKILLS].sort()).toEqual(SKILLS.map((s) => s.name).sort());
  });
});

describe("answerPlan (R22)", () => {
  it("R22: uses the sheet's modifier for each check, save and skill", () => {
    expect(answerPlan(req("check", { ability: "charisma" }), checks)).toEqual({
      count: 1,
      sides: 20,
      modifier: 4,
    });
    expect(answerPlan(req("save", { ability: "strength" }), checks).modifier).toBe(5);
    expect(answerPlan(req("skill", { skill: "Perception" }), checks).modifier).toBe(1);
  });

  it("R22: a skill the sheet doesn't list falls back to no bonus", () => {
    expect(answerPlan(req("skill", { skill: "Survival" }), checks).modifier).toBe(0);
  });

  it("R22: custom dice roll as typed, their bonus kept", () => {
    expect(answerPlan(req("custom", { dice: "2d6+1" }), checks)).toEqual({
      count: 2,
      sides: 6,
      modifier: 1,
    });
    expect(answerPlan(req("custom", { dice: "d8-1" }), checks)).toEqual({
      count: 1,
      sides: 8,
      modifier: -1,
    });
  });
});

describe("checkFace (R22)", () => {
  const d20 = { count: 1, sides: 20, modifier: 3 };
  it("R22: table dice add the sheet's modifier", () => {
    expect(checkFace("12", d20)).toEqual({ ok: true, face: 12, total: 15 });
  });

  it("R22: a face the dice can't show is explained", () => {
    expect(checkFace("21", d20)).toEqual({
      ok: false,
      message: "A d20 shows 1 to 20.",
    });
    expect(checkFace("", d20).ok).toBe(false);
    expect(checkFace("1", { count: 2, sides: 6, modifier: 0 })).toEqual({
      ok: false,
      message: "2d6 shows 2 to 12.",
    });
  });
});
