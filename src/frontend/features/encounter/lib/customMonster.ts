import type { NpcDraft } from "@/features/dm/lib/npcRows";
import type { MonsterAction, MonsterSpecialAbility } from "../types/encounter.types";

/** A monster the DM saved to the campaign library. */
export interface CustomMonster {
  id: string;
  name: string;
  size?: string;
  hp: number;
  ac: number;
  default_initiative: number;
  str_score?: number;
  dex_score?: number;
  con_score?: number;
  int_score?: number;
  wis_score?: number;
  cha_score?: number;
  actions?: unknown;
  special_abilities?: unknown;
  legendary_actions?: unknown;
  damage_resistances?: string[];
  damage_immunities?: string[];
  description?: string | null;
  portrait_url?: string | null;
}

/** A library monster as a combatant to add, its whole stat block included. */
export function customMonsterNpc(m: CustomMonster): NpcDraft {
  return {
    name: m.name,
    size: m.size,
    hp: m.hp,
    ac: m.ac,
    initiative: m.default_initiative,
    str_score: m.str_score,
    dex_score: m.dex_score,
    con_score: m.con_score,
    int_score: m.int_score,
    wis_score: m.wis_score,
    cha_score: m.cha_score,
    actions: m.actions as MonsterAction[] | undefined,
    special_abilities: m.special_abilities as MonsterSpecialAbility[] | undefined,
    legendary_actions: m.legendary_actions as MonsterSpecialAbility[] | undefined,
    damage_resistances: m.damage_resistances,
    damage_immunities: m.damage_immunities,
    description: m.description ?? undefined,
    portrait_url: m.portrait_url ?? undefined,
  };
}
