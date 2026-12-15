import type { Wallet } from "@/core/lib/currency";
import type {
  AbilityName,
  AbilityScoreMethod,
  AbilityScores,
  Character,
} from "./character.types";

/** The character creator's state and its reducer (decision 0003). */

/**
 * The creator's state. Species, class and background are ruleset content
 * keys; every other pick lives in `decisions`, keyed by choice path, and is
 * applied by the rules engine (decision 0003).
 */
export interface WizardState {
  step: 1 | 2 | 3 | 4 | 5 | 6;
  // Step 1
  name: string;
  species: string;
  characterClass: string;
  // Step 2
  background: string;
  /** +2/+1 or +1/+1/+1 over the background's three abilities. */
  backgroundAbilities: Partial<Record<AbilityName, number>>;
  backstory: string;
  alignment: string;
  // Step 3
  abilityScoreMethod: AbilityScoreMethod;
  baseAbilityScores: AbilityScores;
  // Step 4
  decisions: Record<string, string[]>;
  // Step 5
  portraitFile: File | null;
  portraitPreviewUrl: string | null;
  /** Set when rebuilding from an existing character (decision 0011). */
  rebuild: RebuildSource | null;
}

/** What a rebuild keeps from the original, beyond the fields the steps show. */
export interface RebuildSource {
  characterId: string;
  /** The original's name, for "Rebuilding …"; the new name can differ. */
  name: string;
  campaignId: string;
  artUrl: string | null;
  /** The original's wallet: a rebuild keeps its money (decision 0046). */
  money: Wallet;
  personality: Pick<
    Character,
    "personality_traits" | "ideals" | "bonds" | "flaws" | "features_notes"
  >;
}

export const BLANK_SCORES: AbilityScores = {
  strength: 8,
  dexterity: 8,
  constitution: 8,
  intelligence: 8,
  wisdom: 8,
  charisma: 8,
};

export const STANDARD_ARRAY = [15, 14, 13, 12, 10, 8];

export const INITIAL_WIZARD_STATE: WizardState = {
  step: 1,
  name: "",
  species: "",
  characterClass: "",
  background: "",
  backgroundAbilities: {},
  backstory: "",
  alignment: "",
  abilityScoreMethod: "standard_array",
  baseAbilityScores: { ...BLANK_SCORES },
  decisions: {},
  portraitFile: null,
  portraitPreviewUrl: null,
  rebuild: null,
};

export type WizardAction =
  | { type: "SET_STEP"; step: WizardState["step"] }
  | {
      type: "SET_FIELD";
      field: keyof WizardState;
      value: WizardState[keyof WizardState];
    }
  | { type: "SET_SCORE"; ability: AbilityName; value: number }
  | { type: "SET_DECISION"; path: string; values: string[] }
  /** Replace the whole state, e.g. with a rebuild's start (decision 0011). */
  | { type: "START"; state: WizardState };

/** Picks under a species, class or background no longer apply once it changes. */
const OWNER_PREFIX: Partial<Record<keyof WizardState, string>> = {
  species: "species:",
  characterClass: "class:",
  background: "background:",
};

function withoutPrefix(decisions: WizardState["decisions"], prefix: string) {
  return Object.fromEntries(
    Object.entries(decisions).filter(([path]) => !path.startsWith(prefix)),
  );
}

export function wizardReducer(state: WizardState, action: WizardAction): WizardState {
  switch (action.type) {
    case "START":
      return action.state;
    case "SET_STEP":
      return { ...state, step: action.step };
    case "SET_FIELD": {
      const prefix = OWNER_PREFIX[action.field];
      const changed = prefix !== undefined && state[action.field] !== action.value;
      return {
        ...state,
        [action.field]: action.value,
        ...(changed && { decisions: withoutPrefix(state.decisions, prefix) }),
      };
    }
    case "SET_SCORE":
      return {
        ...state,
        baseAbilityScores: {
          ...state.baseAbilityScores,
          [action.ability]: action.value,
        },
      };
    case "SET_DECISION": {
      const rest = Object.fromEntries(
        Object.entries(state.decisions).filter(([path]) => path !== action.path),
      );
      return {
        ...state,
        decisions: action.values.length
          ? { ...rest, [action.path]: action.values }
          : rest,
      };
    }
    default:
      return state;
  }
}

/** Base scores plus bonuses, e.g. a background's or the engine's totals. */
export function withBonuses(
  base: AbilityScores,
  bonuses: Partial<Record<AbilityName, number>>,
): AbilityScores {
  const result = { ...base };
  for (const [ability, bonus] of Object.entries(bonuses) as [AbilityName, number][]) {
    result[ability] += bonus;
  }
  return result;
}
