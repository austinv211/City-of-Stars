import { abilityModifier } from "@/lib/abilityScore";

export type CharacterStatus = "draft" | "active" | "backup";
export type AbilityScoreMethod = "point_buy" | "standard_array" | "rolled";
export type AbilityName =
  "strength" | "dexterity" | "constitution" | "intelligence" | "wisdom" | "charisma";
export type ProficiencyType =
  "skill" | "saving_throw" | "tool" | "weapon" | "armor" | "language";

/** Kinds of change a character can be under (decision 0053). */
export type TransformationKind = "wild_shape" | "polymorph" | "disguise" | "ultimate";

/** A change of form: Wild Shape, Polymorph, a disguise or an ultimate form. */
export interface Transformation {
  kind: TransformationKind;
  /** A monster or form key; for a disguise, the name others see (decision 0070). */
  form: string;
  started_at: string;
  /** The user who applied it. */
  by: string | null;
  /** A disguise's picture. */
  art?: string;
  /** Who holds it by concentrating, and on what (decision 0069). */
  caster?: string;
  spell?: string;
}

export interface AbilityScores {
  strength: number;
  dexterity: number;
  constitution: number;
  intelligence: number;
  wisdom: number;
  charisma: number;
}

export interface Character {
  id: string;
  campaign_id: string;
  owner_id: string;
  name: string;
  species: string;
  class: string;
  subclass: string | null;
  background: string;
  level: number;
  portrait_url: string | null;
  /** Full art: a bigger picture than the portrait, for the encounter screen. */
  art_url: string | null;
  status: CharacterStatus;
  is_locked: boolean;
  backstory: string | null;
  alignment: string | null;
  /** Unread since money moved to `money` (decision 0027, R11); dropped next release. */
  currency_dollars: number;
  /** Counts per denomination of the campaign's currency (decision 0041). */
  money: Record<string, number>;
  spellcasting_ability: string | null;
  // Vital stats
  ac: number | null;
  speed: number;
  size: string;
  // Senses
  darkvision: number | null;
  blindsight: number | null;
  tremorsense: number | null;
  truesight: number | null;
  // Extra movement
  fly_speed: number | null;
  swim_speed: number | null;
  climb_speed: number | null;
  burrow_speed: number | null;
  // Status trackers
  exhaustion: number;
  heroic_inspiration: boolean;
  conditions: string[];
  concentrating_on: string | null;
  // Defenses
  damage_resistances: string[];
  damage_immunities: string[];
  damage_vulnerabilities: string[];
  condition_immunities: string[];
  // HP tracking
  hp_max: number | null;
  hp_current: number | null;
  hp_temp: number;
  /**
   * Kept in step with `transformation` for older apps (decision 0053); read
   * `transformation` instead. Dropped a release after Wild Forms 3a.
   */
  wild_shape: string | null;
  /** What the character has changed into, if anything (decision 0053). */
  transformation: Transformation | null;
  hit_dice_current: number | null;
  // Death saves
  death_save_successes: number;
  death_save_failures: number;
  // Personality & roleplay
  personality_traits: string | null;
  ideals: string | null;
  bonds: string | null;
  flaws: string | null;
  features_notes: string | null;
  // Homebrew
  will_of_void: number;
  will_of_void_notes: string | null;
  // Proficiency categories
  armor_proficiencies: string[];
  weapon_proficiencies: string[];
  tool_proficiencies: string[];
  languages_known: string[];
  saving_throw_proficiencies: string[];
  // Level-up gate
  level_up_pending: boolean;
  // Edit-session lock
  editing_by: string | null;
  editing_since: string | null;
  /** The rules-engine build (decision 0009); null for characters made before it. */
  build: unknown;
}

export interface CharacterSpellSlot {
  id: string;
  character_id: string;
  spell_level: number;
  slots_total: number;
  slots_expended: number;
}

export interface CharacterAbilityScores extends AbilityScores {
  method: AbilityScoreMethod;
  background_bonus_primary: AbilityName | null;
  background_bonus_secondary: AbilityName | null;
}

export interface CharacterProficiency {
  id: string;
  character_id: string;
  skill: string;
  source: "class" | "background" | "feat";
  is_expertise: boolean;
}

export interface CharacterInventoryItem {
  id: string;
  character_id: string;
  item_name: string;
  quantity: number;
  description: string | null;
  weight: number | null;
  is_equipped: boolean;
  is_attuned: boolean;
  requires_attunement: boolean;
  /** Pact of the Blade's bonded weapon (decision 0021). */
  is_pact_weapon: boolean;
}

export interface CharacterResource {
  id: string;
  character_id: string;
  name: string;
  current: number;
  max: number;
  recharge: "short_rest" | "long_rest" | "other";
  sort_order: number;
}

export interface CharacterFeature {
  id: string;
  character_id: string;
  name: string;
  level_gained: number;
  source: "class" | "subclass" | "feat" | "species" | "background" | "custom";
  description: string | null;
  choice: string | null;
  sort_order: number;
}

export interface CharacterAttack {
  id: string;
  character_id: string;
  name: string;
  attack_modifier: number;
  dice_count: number;
  dice_sides: number;
  damage_modifier: number;
  damage_type: string;
  is_ranged: boolean;
  is_spell: boolean;
  is_finesse: boolean;
  is_thrown: boolean;
  is_light: boolean;
  mastery: string | null;
  versatile_sides: number | null;
  notes: string | null;
  /**
   * Worked out from an inventory weapon (decision 0013), not stored: its
   * numbers are current, and there's no row to edit or delete.
   */
  derived?: boolean;
}

export interface CharacterSpell {
  id: string;
  character_id: string;
  name: string;
  level: number;
  school: string | null;
  is_prepared: boolean;
  is_ritual: boolean;
  concentration: boolean;
  casting_time: string | null;
  range_text: string | null;
  components: string[] | null;
  description: string | null;
  damage_type: string | null;
  attack_type: string | null;
  damage_dice: string | null;
}

export interface CharacterWithScores extends Character {
  ability_scores: CharacterAbilityScores | null;
  proficiencies: CharacterProficiency[];
}

export interface DerivedStats {
  proficiencyBonus: number;
  initiative: number;
  modifiers: AbilityScores;
}

// Canonical implementation lives in lib/abilityScore.ts (lib cannot import
// features). Imported for local use below and
// re-exported so the existing call sites across the sheet, encounter and
// wizard keep working unchanged.
export { abilityModifier };

// The sheet maths lives in lib/characterStats.ts; re-exported for its many call sites.
export {
  SKILL_ABILITIES,
  skillBonus,
  passiveScore,
  cantripDiceMultiplier,
  deriveStats,
  finalAbilityScores,
  computeAttackRoll,
} from "../lib/characterStats";
export type { AttackRoll } from "../lib/characterStats";
