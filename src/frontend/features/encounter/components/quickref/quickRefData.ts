import type { AbilityName } from "@/features/characters/types/character.types";

/** Lookup tables for the encounter quick reference. */

export const ABBRS = ["STR", "DEX", "CON", "INT", "WIS", "CHA"] as const;
export const ABILITIES: AbilityName[] = [
  "strength",
  "dexterity",
  "constitution",
  "intelligence",
  "wisdom",
  "charisma",
];

export const SKILL_ABILITY: Record<string, string> = {
  Acrobatics: "DEX",
  "Animal Handling": "WIS",
  Arcana: "INT",
  Athletics: "STR",
  Deception: "CHA",
  History: "INT",
  Insight: "WIS",
  Intimidation: "CHA",
  Investigation: "INT",
  Medicine: "WIS",
  Nature: "INT",
  Perception: "WIS",
  Performance: "CHA",
  Persuasion: "CHA",
  Religion: "INT",
  "Sleight of Hand": "DEX",
  Stealth: "DEX",
  Survival: "WIS",
};

export const SKILL_DESC: Record<string, string> = {
  Acrobatics: "Balance, flip, dive, and roll to stay on your feet.",
  "Animal Handling": "Calm animals, keep mounts steady, and sense animal intent.",
  Arcana: "Recall lore about spells, magic items, and magical traditions.",
  Athletics: "Climb, jump, swim, or perform demanding physical feats.",
  Deception: "Mislead others through lies, misdirection, or disguise.",
  History: "Recall lore about historical events, legends, and civilisations.",
  Insight: "Discern true intentions and detect lies or hidden emotions.",
  Intimidation: "Influence others through threats, hostile action, or force of will.",
  Investigation: "Search for clues, deduce from evidence, and spot hidden things.",
  Medicine: "Stabilise the dying, diagnose illness, or treat wounds.",
  Nature: "Recall lore about terrain, plants, animals, and weather.",
  Perception: "Spot, hear, or otherwise detect the presence of something.",
  Performance: "Entertain an audience through music, dance, acting, or storytelling.",
  Persuasion: "Influence others with tact, diplomacy, and social grace.",
  Religion: "Recall lore about deities, rites, cults, and the undead.",
  "Sleight of Hand": "Perform feats of manual trickery such as pickpocketing.",
  Stealth: "Conceal yourself from enemies and move without being detected.",
  Survival: "Track creatures, forage for food, and navigate the wilderness.",
};

export const SAVE_DESC: Record<string, string> = {
  STR: "Resist being physically forced, grappled, or shoved.",
  DEX: "Dodge area-of-effect attacks, traps, and hazards.",
  CON: "Maintain concentration, resist exhaustion and poison.",
  INT: "Resist memory tampering, illusions, and mental intrusion.",
  WIS: "Resist charms, compulsion, fright, and possession.",
  CHA: "Resist being banished, possessed, or erased from existence.",
};

export const sign = (n: number) => (n >= 0 ? `+${String(n)}` : String(n));
