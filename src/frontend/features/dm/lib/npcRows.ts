import type {
  MonsterAction,
  MonsterSpecialAbility,
} from "@/features/encounter/types/encounter.types";
import type { Database } from "@/types/database";

export interface NpcDraft {
  name: string;
  /** From the stat block; feeding reads it (Crimson Thirst, decision 0082). */
  size?: string;
  hp: number;
  ac: number;
  initiative: number;
  str_score?: number;
  dex_score?: number;
  con_score?: number;
  int_score?: number;
  wis_score?: number;
  cha_score?: number;
  actions?: MonsterAction[];
  special_abilities?: MonsterSpecialAbility[];
  legendary_actions?: MonsterSpecialAbility[];
  damage_resistances?: string[];
  damage_immunities?: string[];
  damage_vulnerabilities?: string[];
  description?: string;
  /** Shown to players instead of `name`. */
  nickname?: string;
  portrait_url?: string;
  art_url?: string;
}

export interface PartyEntry {
  characterId: string;
  name: string;
  ownerId: string;
  portraitUrl: string | null;
  artUrl: string | null;
  /** HP entering the fight, already clamped to hpMax. */
  hp: number;
  /** The sheet's max: the participant's max, not the starting HP. */
  hpMax: number;
  hpTemp: number;
  /** The sheet's current HP, to tell whether the DM changed it. */
  sheetHp: number | null;
  ac: number;
}

/** The 2024 default: three legendary actions per round, for any creature that has them. */
const LEGENDARY_ACTIONS_PER_ROUND = 3;

export type ParticipantRow =
  Database["public"]["Tables"]["encounter_participants"]["Row"];

/** A row's null is a draft's absent field, and a draft's absent field is a row's null. */
const absent = <T>(v: T | null): T | undefined => v ?? undefined;
const nullable = <T>(v: T | undefined): T | null => v ?? null;

/**
 * An NPC encounter_participants row back into draft form. The single reverse
 * mapping, used both to edit a template and to run one -- runTemplate used to
 * hand-copy its own subset of columns and silently dropped resistances,
 * immunities and vulnerabilities.
 */
export function rowToNpc(n: ParticipantRow): NpcDraft {
  return {
    name: n.name,
    size: absent(n.size),
    hp: n.hp_max,
    ac: n.ac,
    initiative: n.initiative_score,
    str_score: absent(n.str_score),
    dex_score: absent(n.dex_score),
    con_score: absent(n.con_score),
    int_score: absent(n.int_score),
    wis_score: absent(n.wis_score),
    cha_score: absent(n.cha_score),
    actions: absent(n.actions) as MonsterAction[] | undefined,
    special_abilities: absent(n.special_abilities) as
      MonsterSpecialAbility[] | undefined,
    legendary_actions: absent(n.legendary_actions) as
      MonsterSpecialAbility[] | undefined,
    damage_resistances: n.damage_resistances,
    damage_immunities: n.damage_immunities,
    damage_vulnerabilities: n.damage_vulnerabilities,
    description: absent(n.description),
    nickname: absent(n.nickname),
    portrait_url: absent(n.portrait_url),
    art_url: absent(n.art_url),
  };
}

/** An NpcDraft as an encounter_participants insert row (is_player=false). */
export function npcInsertRow(encounterId: string, npc: NpcDraft, idx: number) {
  const legendaryBudget = npc.legendary_actions?.length
    ? LEGENDARY_ACTIONS_PER_ROUND
    : 0;
  return {
    encounter_id: encounterId,
    name: npc.name,
    size: nullable(npc.size),
    hp_current: npc.hp,
    hp_max: npc.hp,
    hp_temp: 0,
    ac: npc.ac,
    initiative_score: npc.initiative,
    initiative_order: idx,
    is_player: false,
    conditions: [],
    str_score: nullable(npc.str_score),
    dex_score: nullable(npc.dex_score),
    con_score: nullable(npc.con_score),
    int_score: nullable(npc.int_score),
    wis_score: nullable(npc.wis_score),
    cha_score: nullable(npc.cha_score),
    actions: nullable(npc.actions),
    special_abilities: nullable(npc.special_abilities),
    legendary_actions: npc.legendary_actions?.length ? npc.legendary_actions : null,
    legendary_actions_max: legendaryBudget,
    legendary_actions_remaining: legendaryBudget,
    damage_resistances: npc.damage_resistances ?? [],
    damage_immunities: npc.damage_immunities ?? [],
    damage_vulnerabilities: npc.damage_vulnerabilities ?? [],
    description: nullable(npc.description),
    nickname: nullable(npc.nickname),
    portrait_url: nullable(npc.portrait_url),
    art_url: nullable(npc.art_url),
  };
}
