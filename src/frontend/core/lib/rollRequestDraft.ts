import { checkDice } from "./diceInput";
import type { Advantage, RollKind } from "./rollRequests";
import type { NewRollRequest } from "./rollRequestsApi";

export type RollRequestFields = Omit<NewRollRequest, "campaignId">;

/** The request dialog's form, before it becomes a request (R20). */
export interface Draft {
  everyone: boolean;
  chosen: string[];
  kind: RollKind;
  ability: string;
  skill: string;
  dice: string;
  dc: string;
  showDc: boolean;
  advantage: Advantage;
  message: string;
}

export const KINDS: { id: RollKind; name: string }[] = [
  { id: "check", name: "Ability check" },
  { id: "save", name: "Saving throw" },
  { id: "skill", name: "Skill" },
  { id: "custom", name: "Dice" },
];
export const ADVANTAGE: { id: Advantage; name: string }[] = [
  { id: "normal", name: "Normal" },
  { id: "advantage", name: "Advantage" },
  { id: "disadvantage", name: "Disadvantage" },
];
export const title = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export const START: Draft = {
  everyone: true,
  chosen: [],
  kind: "check",
  ability: "strength",
  skill: "Perception",
  dice: "",
  dc: "",
  showDc: false,
  advantage: "normal",
  message: "",
};

/** What's wrong with a draft, in plain words, or null. */
export function problem(d: Draft, who: string[]): string | null {
  if (who.length === 0) return "Choose at least one character.";
  if (d.kind === "custom" && !(checkDice(d.dice).ok && d.dice.includes("d"))) {
    return "Type dice, like 1d20, 2d6 or 1d8+2.";
  }
  const dc = Number(d.dc);
  if (d.dc.trim() !== "" && (!Number.isInteger(dc) || dc < 1 || dc > 40)) {
    return "A DC is a whole number from 1 to 40.";
  }
  return null;
}

export function fields(d: Draft, who: string[]): RollRequestFields {
  return {
    characterIds: who,
    kind: d.kind,
    ability: d.kind === "check" || d.kind === "save" ? d.ability : undefined,
    skill: d.kind === "skill" ? d.skill : undefined,
    dice: d.kind === "custom" ? d.dice.trim() : undefined,
    dc: d.dc.trim() === "" ? undefined : Number(d.dc),
    showDc: d.showDc,
    advantage: d.advantage,
    message: d.message.trim(),
  };
}

const SHORT: Record<string, string> = {
  STR: "strength",
  DEX: "dexterity",
  CON: "constitution",
  INT: "intelligence",
  WIS: "wisdom",
  CHA: "charisma",
};

/**
 * A request started from a trigger notice (R20): its character chosen, and
 * the check or save it names ("then WIS check or Unconscious"), if any.
 */
export function draftFromNotice(message: string, characterId: string): Partial<Draft> {
  const base = { everyone: false, chosen: [characterId] };
  const m = /\b(STR|DEX|CON|INT|WIS|CHA)\s+(check|save|saving throw)\b/i.exec(message);
  if (!m) return base;
  return {
    ...base,
    kind: m[2].toLowerCase() === "check" ? "check" : "save",
    ability: SHORT[m[1].toUpperCase()],
  };
}
