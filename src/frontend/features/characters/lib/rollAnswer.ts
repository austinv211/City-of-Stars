import type { CheckModifiers } from "./checkModifiers";
import type { AbilityName } from "../types/character.types";

/** What to throw for a request, and the sheet's bonus to add (R22). */
export interface AnswerPlan {
  count: number;
  sides: number;
  modifier: number;
}

export function answerPlan(
  r: {
    kind: string;
    ability: string | null;
    skill: string | null;
    dice: string | null;
  },
  checks: CheckModifiers,
): AnswerPlan {
  const ability = r.ability as AbilityName | null;
  switch (r.kind) {
    case "check":
      return { count: 1, sides: 20, modifier: ability ? checks.abilities[ability] : 0 };
    case "save":
      return { count: 1, sides: 20, modifier: ability ? checks.saves[ability].mod : 0 };
    case "skill":
      return {
        count: 1,
        sides: 20,
        modifier: checks.skills.find((s) => s.name === r.skill)?.mod ?? 0,
      };
    default: {
      const m = /^\s*(\d*)d(\d+)([+-]\d+)?\s*$/.exec(r.dice ?? "");
      if (!m) return { count: 1, sides: 20, modifier: 0 };
      return {
        count: m[1] ? Number(m[1]) : 1,
        sides: Number(m[2]),
        modifier: m[3] ? Number(m[3]) : 0,
      };
    }
  }
}

const diceName = (p: AnswerPlan) =>
  p.count === 1 ? `A d${String(p.sides)}` : `${String(p.count)}d${String(p.sides)}`;

/** A face typed from table dice, checked against what the dice can show. */
export function checkFace(
  text: string,
  plan: AnswerPlan,
): { ok: true; face: number; total: number } | { ok: false; message: string } {
  const lo = plan.count;
  const hi = plan.count * plan.sides;
  const face = Number(text.trim());
  if (text.trim() === "" || !Number.isInteger(face) || face < lo || face > hi) {
    return {
      ok: false,
      message: `${diceName(plan)} shows ${String(lo)} to ${String(hi)}.`,
    };
  }
  return { ok: true, face, total: face + plan.modifier };
}
