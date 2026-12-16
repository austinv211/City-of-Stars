import type { MonsterContent } from "@/addons/sdk";
import { statsOf, withStats, type CustomForm, type FormStats } from "./customForms";

/** Ability score names, in stat-block order. */
export const SCORES = [
  ["strength", "STR"],
  ["dexterity", "DEX"],
  ["constitution", "CON"],
  ["intelligence", "INT"],
  ["wisdom", "WIS"],
  ["charisma", "CHA"],
] as const;

export const SPEEDS = [
  ["walk", "Speed"],
  ["climb", "Climb"],
  ["swim", "Swim"],
  ["fly", "Fly"],
] as const;

export const SIZES = ["Tiny", "Small", "Medium", "Large", "Huge", "Gargantuan"];

type ScoreKey = (typeof SCORES)[number][0];
type SpeedKey = (typeof SPEEDS)[number][0];

/** The editor's fields, as typed. Numbers stay text until saved. */
export interface FormDraft {
  form: CustomForm;
  name: string;
  size: string;
  cr: string;
  ac: string;
  hp: string;
  scores: Record<ScoreKey, string>;
  speeds: Record<SpeedKey, string>;
}

/** A draft of a form, its fields filled from its stat block. */
export function draftOf(form: CustomForm): FormDraft {
  const s = statsOf(form.block);
  return {
    form,
    name: s.name,
    size: s.size,
    cr: s.cr,
    ac: String(s.ac),
    hp: String(s.hp),
    scores: Object.fromEntries(SCORES.map(([k]) => [k, String(s.scores[k])])) as Record<
      ScoreKey,
      string
    >,
    speeds: {
      walk: String(s.walk),
      climb: String(s.climb),
      swim: String(s.swim),
      fly: String(s.fly),
    },
  };
}

/** The same draft refilled from another starting block, keeping who has it. */
export function refill(draft: FormDraft, start: CustomForm): FormDraft {
  return draftOf({
    ...start,
    id: draft.form.id,
    kind: draft.form.kind,
    granted: draft.form.granted,
    block: { ...start.block, key: draft.form.block.key },
  });
}

const whole = (text: string, min: number, max: number) => {
  const n = Number(text.trim());
  return text.trim() !== "" && Number.isInteger(n) && n >= min && n <= max ? n : null;
};

function numbers(d: FormDraft): Omit<FormStats, "name" | "size" | "cr"> | string {
  const ac = whole(d.ac, 1, 30);
  const hp = whole(d.hp, 1, 999);
  if (ac === null) return "AC is a whole number from 1 to 30.";
  if (hp === null) return "HP is a whole number from 1 to 999.";
  const scores = SCORES.map(
    ([k, label]) => [k, whole(d.scores[k], 1, 30), label] as const,
  );
  const badScore = scores.find(([, n]) => n === null);
  if (badScore) return `${badScore[2]} is a whole number from 1 to 30.`;
  const speeds = SPEEDS.map(
    ([k, label]) => [k, whole(d.speeds[k], 0, 300), label] as const,
  );
  const badSpeed = speeds.find(([, n]) => n === null);
  if (badSpeed) return `${badSpeed[2]} is a whole number of feet, 0 to 300.`;
  const ft = Object.fromEntries(speeds.map(([k, n]) => [k, n])) as Record<
    SpeedKey,
    number
  >;
  return {
    ac,
    hp,
    scores: Object.fromEntries(
      scores.map(([k, n]) => [k, n]),
    ) as MonsterContent["scores"],
    ...ft,
  };
}

/** The form to save, or why it can't be saved. */
export function formOf(d: FormDraft): CustomForm | string {
  const name = d.name.trim();
  if (!name) return "Give the form a name.";
  if (!/^\d+(\/\d+)?$/.test(d.cr.trim())) return "CR is a number such as 2 or 1/4.";
  const n = numbers(d);
  if (typeof n === "string") return n;
  const block = withStats(d.form.block, { ...n, name, size: d.size, cr: d.cr.trim() });
  return { ...d.form, block };
}
