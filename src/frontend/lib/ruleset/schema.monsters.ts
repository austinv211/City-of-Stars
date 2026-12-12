import { z } from "zod";
import { ContentKey, Source } from "./schema.shared";

/** A trait or action from a 2024 stat block. */
const Entry = z.object({ name: z.string(), desc: z.string() });

/** Actions also carry what a roll needs, when the block gives an attack. */
const MonsterAction = Entry.extend({
  attackBonus: z.number().int().optional(),
  /** "2d6+5": the damage on a hit or failed save. */
  damageDice: z
    .string()
    .regex(/^\d+d\d+([+-]\d+)?$/)
    .optional(),
  damageType: z.string().optional(),
});
export type MonsterAction = z.infer<typeof MonsterAction>;

const Score = z.number().int().min(0).max(30);

/** A 2024 SRD stat block (decision 0012). */
export const Monster = z.object({
  kind: z.literal("monster"),
  key: ContentKey,
  name: z.string(),
  /** "Small Fey (Goblinoid), Chaotic Neutral · CR 1/4". */
  summary: z.string(),
  source: Source,
  size: z.string(),
  type: z.string(),
  alignment: z.string(),
  ac: z.number().int(),
  initiative: z.number().int(),
  hp: z.number().int().positive(),
  hitDice: z.string().optional(),
  /** As written: "10 ft., Swim 40 ft.". */
  speed: z.string(),
  walkSpeed: z.number().int().min(0),
  scores: z.object({
    strength: Score,
    dexterity: Score,
    constitution: Score,
    intelligence: Score,
    wisdom: Score,
    charisma: Score,
  }),
  senses: z.string(),
  languages: z.string(),
  cr: z.string().regex(/^\d+(\/\d+)?$/),
  xp: z.number().int().min(0),
  resistances: z.array(z.string()),
  vulnerabilities: z.array(z.string()),
  damageImmunities: z.array(z.string()),
  conditionImmunities: z.array(z.string()),
  /** Skills and gear, one per line. */
  details: z.string().optional(),
  traits: z.array(Entry),
  actions: z.array(MonsterAction),
  bonusActions: z.array(MonsterAction),
  reactions: z.array(MonsterAction),
  legendaryActions: z.array(MonsterAction),
});
export type MonsterContent = z.infer<typeof Monster>;
