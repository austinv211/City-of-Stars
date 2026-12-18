import type { ComponentType, ReactNode } from "react";
import type { MonsterContent } from "@/lib/ruleset/schema";

/**
 * The add-on contract (stage 2, R1; decision 0030).
 *
 * An add-on is two pieces: a small, eager **listing** (identity and gallery
 * art, enough for the gallery) and a lazy **module** (mechanics, slots,
 * hooks, settings), loaded only for campaigns that switched it on.
 *
 * Bump CONTRACT_VERSION when a change would break existing add-ons; an
 * add-on built for another version can't be switched on (R9).
 */
export const CONTRACT_VERSION = 1;

export type AddOnStatus = "available" | "coming-soon";

export interface AddOnListing {
  /** Lower-case, digits and dashes: `crimson-thirst`. */
  id: string;
  name: string;
  tagline: string;
  description: string;
  /** What it adds, a few words each, shown as chips. */
  adds: string[];
  /** The 16:9 card art (spec in docs/references/addons.md). */
  Art: ComponentType<{ className?: string }>;
  status: AddOnStatus;
}

// ── Mechanics bundle (stage 1 format, keys in place of ids) ─────────────────

export interface BundleMeter {
  key: string;
  scope: "party" | "character";
  name: string;
  description?: string;
  icon?: string;
  color?: string;
  min_value?: number;
  max_value: number;
  start_value?: number;
  /** Applies to no one until `set_addon_member` adds a character (decision 0077). */
  members?: boolean;
}

export interface BundleAbility {
  key: string;
  name: string;
  description?: string;
  cost_meter?: string;
  cost_amount?: number;
  /** Who may use it (decision 0036): enforced by the database. */
  who: "dm" | "approval" | "player";
  slot?: "action" | "bonus" | "reaction" | "free";
  /** A meter, by key, that must reach `requires_value` first (decision 0060). */
  requires_meter?: string;
  requires_value?: number;
  /**
   * Carries a form to apply, so core's lists leave it to the add-on, which
   * passes the form with the SDK's `useAddOnMechanics().use` (decision 0060).
   */
  transforms?: boolean;
  /** Its details may name another character in the campaign (decision 0069). */
  targets_others?: boolean;
  /** Spends one of the user's spell slots of at least this level. */
  spell_slot?: number;
  /** The user concentrates on it; ending either ends the other. */
  concentration?: boolean;
  /** Heals its user by `{ heal: n }` in its details; core leaves it to the add-on (0078). */
  heals?: boolean;
  /**
   * An effect the database runs (decision 0083): it checks the details,
   * writes the summary the DM reads, and applies it. Core leaves it to the
   * add-on.
   */
  effect?: "feed" | "give_blood";
  /** Only for characters `set_addon_member` added (decision 0077). */
  members?: boolean;
}

export interface BundleTrigger {
  /**
   * Names the trigger, so bundle sync can add it to campaigns that already
   * have the add-on on (decision 0098). Unkeyed triggers come only with
   * the first install.
   */
  key?: string;
  /**
   * `turn_started`: a combatant's turn begins, from the database, with no
   * DM screen needed. With `event_meter` it fires only while the
   * character's value is at least `event_value` (decision 0098).
   */
  event_kind:
    | "ability_used"
    | "meter_reaches"
    | "short_rest"
    | "long_rest"
    | "encounter_ended"
    | "turn_started";
  /** For `encounter_ended`: only for a character still in Wild Shape. */
  event_condition?: "wild_shape";
  event_ability?: string;
  event_meter?: string;
  event_value?: number;
  /**
   * `request_save`: asks the character for a `save_ability` save at
   * `save_dc`; a fail sets `target_meter` to `amount`. Not asked when it
   * already is there.
   */
  effect: "add" | "subtract" | "reset_min" | "reset_max" | "notify" | "request_save";
  save_ability?:
    "strength" | "dexterity" | "constitution" | "intelligence" | "wisdom" | "charisma";
  save_dc?: number;
  amount?: string;
  message?: string;
  target?: "same" | "party" | "all";
  target_meter?: string;
}

export interface AddOnBundle {
  meters?: BundleMeter[];
  abilities?: BundleAbility[];
  triggers?: BundleTrigger[];
}

// ── Slots: named places in the app an add-on can draw into ──────────────────

export interface SlotProps {
  /** A panel on the character sheet, below the rest of it. */
  sheetPanel: { campaignId: string; characterId: string; canEdit: boolean };
  /**
   * The character's play state, at the top of the sheet, above the stats
   * (decision 0086): what the player watches during play.
   */
  sheetTop: { campaignId: string; characterId: string; canEdit: boolean };
  /**
   * A small badge on a character card and encounter row. A badge marked
   * `data-addon-accent="danger"` turns the card's border to the danger
   * colour (decision 0081).
   */
  characterBadge: { campaignId: string; characterId: string };
  /**
   * A section in the encounter quick reference. `canEdit`: the viewer is
   * the DM or the character's owner.
   */
  encounterSection: { campaignId: string; characterId: string; canEdit: boolean };
  /** A panel on the campaign page. */
  campaignPanel: { campaignId: string; isDM: boolean };
  /** The DM's settings for the add-on, in its gallery card. */
  settings: {
    campaignId: string;
    settings: Record<string, unknown>;
    onChange: (next: Record<string, unknown>) => void;
  };
  /**
   * A step in the character creator. `setChoice` keeps a value for this
   * add-on; `onCharacterCreated` gets it once the character exists (0079).
   */
  creatorStep: {
    campaignId: string;
    characterName: string;
    choice: unknown;
    setChoice: (choice: unknown) => void;
  };
  /**
   * Wraps a character's portrait (decision 0058). `children` is the app's own
   * portrait: draw it when there is nothing to change.
   */
  portrait: {
    campaignId: string;
    characterId: string;
    size: PortraitSize;
    /** The portrait is a circle (most avatars) rather than a square. */
    round: boolean;
    transformation: PortraitTransformation | null;
    children: ReactNode;
  };
}

/** Where a portrait is drawn: the sheet header, a card, or a small avatar. */
export type PortraitSize = "sheet" | "card" | "avatar";

/** The character's current form, if any (decision 0053). */
export interface PortraitTransformation {
  kind: "wild_shape" | "polymorph" | "disguise" | "ultimate";
  /** The form's ruleset key; a disguise's name (decision 0070). */
  form: string;
  /** A disguise's picture. */
  art?: string;
}

export type SlotName = keyof SlotProps;

export type AddOnSlots = { [K in SlotName]?: ComponentType<SlotProps[K]> };

// ── Hooks: callbacks the app makes ──────────────────────────────────────────

export interface HookContext {
  /**
   * After a rest. `sceneBy` is the add-on that plays its own scene for it
   * (decision 0085), or null: any other add-on keeps its scene to itself.
   */
  onRest: RestContext & { sceneBy: string | null };
  onTurnStart: { campaignId: string; encounterId: string; characterId: string | null };
  /**
   * A new turn, on every DM screen showing the encounter, however the turn
   * moved (decision 0081). Several DM screens may each hear it: key writes.
   */
  onTurnStartDM: {
    campaignId: string;
    encounterId: string;
    round: number;
    participantId: string;
    characterId: string | null;
  };
  onAbilityUsed: { campaignId: string; abilityId: string; characterId: string };
  /** After the creator inserts a character, with this add-on's choice (0079). */
  onCharacterCreated: { campaignId: string; characterId: string; choice: unknown };
}

export type HookName = keyof HookContext;

/** Who rested, and how. */
export interface RestContext {
  campaignId: string;
  characterId: string;
  kind: "short" | "long";
}

export type AddOnHooks = {
  [K in HookName]?: (ctx: HookContext[K]) => void | Promise<void>;
} & {
  /**
   * Why this character's rests restore no HP or Hit Dice, or null when they
   * heal as usual (decision 0079).
   */
  restLimit?: (ctx: {
    campaignId: string;
    characterId: string;
  }) => Promise<string | null>;
  /**
   * Whether this add-on plays its own scene for this rest, in place of any
   * other's (decision 0085). The first add-on to say yes plays it.
   */
  claimsRestScene?: (ctx: RestContext) => Promise<boolean>;
  /** Swap a character's portrait, or return undefined to keep it. */
  characterPortrait?: (ctx: {
    campaignId: string;
    characterId: string;
  }) => string | undefined;
};

// ── Settings ────────────────────────────────────────────────────────────────

export type SettingField =
  | { kind: "boolean"; label: string; default: boolean }
  | { kind: "number"; label: string; default: number; min?: number; max?: number }
  | { kind: "choice"; label: string; default: string; options: string[] };

export type SettingsSchema = Record<string, SettingField>;

// ── Forms ───────────────────────────────────────────────────────────────────

/**
 * A form an add-on brings (decision 0064): a whole stat block, by key, and
 * who has it. Core resolves its key and lists a `form` on the Wild Shape row
 * of each character granted it; an `ultimate` form is the add-on's to use.
 */
export interface AddOnForm {
  key: string;
  block: MonsterContent;
  kind: "form" | "ultimate";
  /** Character ids. */
  granted: readonly string[];
}

// ── The module ──────────────────────────────────────────────────────────────

export interface AddOn {
  id: string;
  /** The add-on's own version; also the schema version of its stored data. */
  version: number;
  contractVersion: number;
  mechanics: AddOnBundle;
  slots?: AddOnSlots;
  hooks?: AddOnHooks;
  settings?: SettingsSchema;
  /** Moves stored data from an older version to `version` (R8). */
  migrate?: (data: unknown, fromVersion: number) => unknown;
  /** The forms in the add-on's campaign data (decision 0064). */
  forms?: (data: unknown) => readonly AddOnForm[];
  /** Its meters, by bundle key, that it draws itself, so core's lists skip them (0079). */
  drawsMeters?: readonly string[];
  /**
   * Whether its meter, by bundle key, fits this character; false hides it
   * wherever a character's meters are listed (decision 0087).
   */
  showsMeter?: (meterKey: string, character: { class: string | null }) => boolean;
}

/** One registry entry: the eager listing, and the module loader if there is one. */
export interface AddOnEntry {
  listing: AddOnListing;
  load?: () => Promise<{ default: AddOn }>;
}
