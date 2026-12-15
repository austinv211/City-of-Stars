/**
 * 2024 Wild Shape's timing rules (Druid, Level 2: Wild Shape; plan
 * wild-forms-addon R1; decision 0054). The app has no game clock, so the
 * duration is shown, and the form ends on the events the app can see.
 */

/** The sheet's resource row that counts Wild Shape uses. */
export const WILD_SHAPE = "Wild Shape";

/** Conditions that are or include Incapacitated: each ends a form. */
const INCAPACITATING = [
  "Incapacitated",
  "Paralyzed",
  "Petrified",
  "Stunned",
  "Unconscious",
];

/** Where the character stands in an active encounter, if in one. */
export interface EncounterTurn {
  myTurn: boolean;
  bonusUsed: boolean;
}

export interface ShiftState {
  /** Uses left, or null when the sheet doesn't track them. */
  usesLeft: number | null;
  encounter: EncounterTurn | null;
  conditions: readonly string[];
  hp: number;
}

/** Why the character can't shape-shift (or leave a form) now, or null if it can. */
export function whyCantShift(s: ShiftState, leaving = false): string | null {
  const blocking = s.conditions.find((c) => INCAPACITATING.includes(c));
  if (blocking) return `You can't shape-shift while ${blocking}.`;
  if (s.hp <= 0) return "You can't shape-shift at 0 HP.";
  if (!leaving && s.usesLeft !== null && s.usesLeft <= 0)
    return "No Wild Shape uses left.";
  if (s.encounter && !s.encounter.myTurn)
    return "Wait for your turn: Wild Shape takes a Bonus Action.";
  if (s.encounter?.bonusUsed) return "Your Bonus Action is spent this turn.";
  return null;
}

/** How long a form lasts: half the Druid level in hours, rounded down. */
export function durationHours(druidLevel: number): number {
  return Math.floor(druidLevel / 2);
}

/** Whether these conditions or this HP end a Wild Shape form (the database does it too). */
export function formEnds(conditions: readonly string[], hp: number): boolean {
  return hp <= 0 || conditions.some((c) => INCAPACITATING.includes(c));
}

/** A Short Rest gives back one Wild Shape use. */
export function shortRestUses(current: number, max: number): number {
  return Math.min(max, current + 1);
}

/** Every Beast form the Druid knows, from its build's Wild Shape picks. */
export function knownFormKeys(
  build: { decisions: Record<string, string[] | undefined> } | null,
): string[] {
  if (!build) return [];
  const keys = Object.entries(build.decisions)
    .filter(([id]) => /\/wild-shape-forms-\d+$/.test(id))
    .flatMap(([, picked]) => picked ?? []);
  return [...new Set(keys)];
}
