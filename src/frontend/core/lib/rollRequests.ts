import type { Tables } from "@/types/database";

/** A DM's request for a roll (decision 0042). */
export type RollRequest = Tables<"roll_requests">;
/** One asked character's row: waiting, or their answer. */
export type RollTarget = Tables<"roll_request_targets">;
export type RollKind = "check" | "save" | "skill" | "custom";
export type Advantage = "normal" | "advantage" | "disadvantage";

export const ABILITY_NAMES = [
  "strength",
  "dexterity",
  "constitution",
  "intelligence",
  "wisdom",
  "charisma",
] as const;

/**
 * The 2024 skills, for the DM's request dialog. A unit test keeps this the
 * same as the sheet's list, which lives in the characters feature.
 */
export const ROLL_SKILLS = [
  "Acrobatics",
  "Animal Handling",
  "Arcana",
  "Athletics",
  "Deception",
  "History",
  "Insight",
  "Intimidation",
  "Investigation",
  "Medicine",
  "Nature",
  "Perception",
  "Performance",
  "Persuasion",
  "Religion",
  "Sleight of Hand",
  "Stealth",
  "Survival",
] as const;

const title = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** "Wisdom saving throw", "Perception check", "2d6+1 roll". */
export function rollLabel(r: {
  kind: string;
  ability: string | null;
  skill: string | null;
  dice: string | null;
}): string {
  switch (r.kind) {
    case "save":
      return `${title(r.ability ?? "")} saving throw`;
    case "check":
      return `${title(r.ability ?? "")} check`;
    case "skill":
      return `${r.skill ?? ""} check`;
    default:
      return `${(r.dice ?? "").trim()} roll`;
  }
}

/** Meeting the DC passes (R23). */
export function outcome(
  total: number | null,
  dc: number | null,
): "pass" | "fail" | null {
  if (total === null || dc === null) return null;
  return total >= dc ? "pass" : "fail";
}

/** "an Insight check", "a Wisdom saving throw". Labels start with a word or dice. */
export function aOrAn(label: string): string {
  return `${/^[aeiou]/i.test(label) ? "an" : "a"} ${label}`;
}
