import type { MonsterAction as Action, MonsterContent } from "@/lib/ruleset/schema";
import type { MonsterAction } from "@/features/encounter/types/encounter.types";
import type { NpcDraft } from "../hooks/useEncounterManager";

/**
 * A 2024 SRD stat block (decision 0012) as the app stores monsters: a
 * custom_monsters library row, or an encounter NPC. Picking one copies it,
 * so a campaign's library never changes under it when the content does.
 */

export const SIZES = ["Tiny", "Small", "Medium", "Large", "Huge", "Gargantuan"];
export const CREATURE_TYPES = [
  "aberration",
  "beast",
  "celestial",
  "construct",
  "dragon",
  "elemental",
  "fey",
  "fiend",
  "giant",
  "humanoid",
  "monstrosity",
  "ooze",
  "plant",
  "undead",
];

/** "Fey (Goblinoid)" → "fey"; "Swarm of Tiny Beasts" → "beast". */
const libraryType = (type: string) =>
  CREATURE_TYPES.find((t) => type.toLowerCase().includes(t)) ?? "monstrosity";

const asAction = (a: Action, suffix = ""): MonsterAction => ({
  name: `${a.name}${suffix}`,
  desc: a.desc,
  attack_bonus: a.attackBonus,
  damage_dice: a.damageDice,
  damage_type: a.damageType,
});

/** Bonus actions and reactions have no column of their own; they ride with the actions, labelled. */
function actions(m: MonsterContent): MonsterAction[] {
  return [
    ...m.actions.map((a) => asAction(a)),
    ...m.bonusActions.map((a) => asAction(a, " (Bonus Action)")),
    ...m.reactions.map((a) => asAction(a, " (Reaction)")),
  ];
}

const named = ({ name, desc }: { name: string; desc: string }) => ({ name, desc });

/** What the library has no column for, as its free-text description. */
function description(m: MonsterContent): string | null {
  const lines = [
    m.details,
    m.vulnerabilities.length > 0 && `Vulnerabilities: ${m.vulnerabilities.join(", ")}`,
    m.speed !== `${String(m.walkSpeed)} ft.` && `Speed: ${m.speed}`,
  ].filter(Boolean);
  return lines.length > 0 ? lines.join("\n") : null;
}

const scores = (m: MonsterContent) => ({
  str_score: m.scores.strength,
  dex_score: m.scores.dexterity,
  con_score: m.scores.constitution,
  int_score: m.scores.intelligence,
  wis_score: m.scores.wisdom,
  cha_score: m.scores.charisma,
});

/** "Medium or Small": the library and an encounter hold one size. */
const oneSize = (m: MonsterContent) => m.size.split(" ")[0];

/** The custom_monsters row for a stat block, less campaign_id. */
export function monsterLibraryRow(m: MonsterContent) {
  return {
    name: m.name,
    size: oneSize(m),
    type: libraryType(m.type),
    alignment: m.alignment,
    hp: m.hp,
    ac: m.ac,
    speed: m.walkSpeed,
    cr: m.cr,
    xp: m.xp,
    default_initiative: m.initiative,
    ...scores(m),
    actions: actions(m),
    special_abilities: m.traits.map(named),
    legendary_actions: m.legendaryActions.map(named),
    damage_resistances: m.resistances,
    damage_immunities: m.damageImmunities,
    condition_immunities: m.conditionImmunities,
    senses: m.senses || null,
    languages: m.languages || null,
    description: description(m),
  };
}

/** A stat block straight into an encounter. */
export function monsterNpc(m: MonsterContent): NpcDraft {
  return {
    name: m.name,
    size: oneSize(m),
    hp: m.hp,
    ac: m.ac,
    initiative: m.initiative,
    ...scores(m),
    actions: actions(m),
    special_abilities: m.traits.map(named),
    legendary_actions: m.legendaryActions.map(named),
    damage_resistances: m.resistances,
    damage_immunities: m.damageImmunities,
    damage_vulnerabilities: m.vulnerabilities,
    description: description(m) ?? undefined,
  };
}
