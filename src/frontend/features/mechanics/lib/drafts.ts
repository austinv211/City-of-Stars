import type { Ability, Meter, MeterColor, Slot, Who } from "@/core/lib/mechanics";

export const METER_COLORS: { id: MeterColor; name: string }[] = [
  { id: "indigo", name: "Indigo" },
  { id: "rose", name: "Rose" },
  { id: "copper", name: "Copper" },
  { id: "gold", name: "Gold" },
  { id: "moss", name: "Moss" },
  { id: "teal", name: "Teal" },
  { id: "steel", name: "Steel" },
  { id: "slate", name: "Slate" },
];

/** A meter as the form edits it: numbers as typed. */
export interface MeterDraft {
  name: string;
  description: string;
  scope: "party" | "character";
  color: MeterColor;
  min: string;
  max: string;
  start: string;
}

export type MeterFields = Pick<
  Meter,
  "name" | "description" | "scope" | "color" | "min_value" | "max_value" | "start_value"
>;

const NEW_METER: MeterDraft = {
  name: "",
  description: "",
  scope: "character",
  color: "indigo",
  min: "0",
  max: "5",
  start: "0",
};

export function meterDraft(m?: Meter): MeterDraft {
  if (!m) return NEW_METER;
  return {
    name: m.name,
    description: m.description ?? "",
    scope: m.scope as MeterDraft["scope"],
    color: m.color as MeterColor,
    min: String(m.min_value),
    max: String(m.max_value),
    start: String(m.start_value),
  };
}

const WHOLE = /^-?\d+$/;

/** Checks a meter draft (R2); the first problem in plain words, or the row. */
export function checkMeter(d: MeterDraft): { error: string } | { fields: MeterFields } {
  if (!d.name.trim()) return { error: "Give the meter a name." };
  if (![d.min, d.max, d.start].every((v) => WHOLE.test(v.trim()))) {
    return { error: "Use whole numbers for the lowest, highest and starting values." };
  }
  const [min, max, start] = [d.min, d.max, d.start].map((v) => Number(v.trim()));
  if (max <= min) return { error: "The highest value must be above the lowest." };
  if (start < min || start > max) {
    return { error: `Start somewhere from ${String(min)} to ${String(max)}.` };
  }
  return {
    fields: {
      name: d.name.trim(),
      description: d.description.trim() || null,
      scope: d.scope,
      color: d.color,
      min_value: min,
      max_value: max,
      start_value: start,
    },
  };
}

export interface AbilityDraft {
  name: string;
  description: string;
  costMeterId: string;
  costAmount: string;
  who: Who;
  slot: Slot | "";
  allCharacters: boolean;
  characterIds: string[];
}

export type AbilityFields = Pick<
  Ability,
  | "name"
  | "description"
  | "cost_meter_id"
  | "cost_amount"
  | "who"
  | "slot"
  | "all_characters"
  | "character_ids"
>;

const NEW_ABILITY: AbilityDraft = {
  name: "",
  description: "",
  costMeterId: "",
  costAmount: "1",
  who: "approval",
  slot: "",
  allCharacters: true,
  characterIds: [],
};

export function abilityDraft(a?: Ability): AbilityDraft {
  if (!a) return NEW_ABILITY;
  return {
    name: a.name,
    description: a.description ?? "",
    costMeterId: a.cost_meter_id ?? "",
    costAmount: a.cost_amount > 0 ? String(a.cost_amount) : "1",
    who: a.who as Who,
    slot: (a.slot ?? "") as Slot | "",
    allCharacters: a.all_characters,
    characterIds: a.character_ids,
  };
}

/** Checks an ability draft (R4). */
export function checkAbility(
  d: AbilityDraft,
): { error: string } | { fields: AbilityFields } {
  if (!d.name.trim()) return { error: "Give the ability a name." };
  if (d.costMeterId && !/^\d+$/.test(d.costAmount.trim())) {
    return { error: "Type the cost as a whole number, like 2." };
  }
  if (!d.allCharacters && d.characterIds.length === 0) {
    return { error: "Choose at least one character, or let everyone use it." };
  }
  return {
    fields: {
      name: d.name.trim(),
      description: d.description.trim() || null,
      cost_meter_id: d.costMeterId || null,
      cost_amount: d.costMeterId ? Number(d.costAmount.trim()) : 0,
      who: d.who,
      slot: d.slot || null,
      all_characters: d.allCharacters,
      character_ids: d.allCharacters ? [] : d.characterIds,
    },
  };
}
