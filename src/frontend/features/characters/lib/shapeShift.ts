import type { Ability, MonsterContent } from "@/lib/ruleset/schema";
import { formSpeeds, HYBRID_PREFIX } from "@/lib/ruleset/wildShape";
import {
  finalAbilityScores,
  type CharacterAttack,
  type CharacterWithScores,
  type Transformation,
} from "../types/character.types";

/**
 * Wild Shape (decision 0020): while shape-shifted, the Beast's stat block
 * replaces the sheet's AC, speeds, size, physical scores and attacks. The
 * Druid keeps its Hit Points, Hit Dice, Intelligence, Wisdom and Charisma,
 * proficiencies and features. Nothing here is stored; the sheet shows this
 * in place of the character while `wild_shape` names a form.
 */

/**
 * What the character's change means for the sheet (decisions 0020, 0061,
 * 0069): Wild Shape, a full ultimate form and Polymorph take a stat block;
 * a hybrid keeps the character's own numbers. None of them can cast spells.
 * A disguise changes no numbers (decision 0070).
 */
export function transformed(character: CharacterWithScores | null): {
  kind: "wild_shape" | "ultimate" | "polymorph";
  statBlock: string | null;
  noSpells: true;
} | null {
  const t = character?.transformation;
  if (t?.kind !== "wild_shape" && t?.kind !== "ultimate" && t?.kind !== "polymorph") {
    return null;
  }
  const hybrid = t.form.startsWith(HYBRID_PREFIX);
  return { kind: t.kind, statBlock: hybrid ? null : t.form, noSpells: true };
}

const PHYSICAL: readonly Ability[] = ["strength", "dexterity", "constitution"];
const ALL: readonly Ability[] = [...PHYSICAL, "intelligence", "wisdom", "charisma"];

/** The character as the sheet shows it in `form`. */
export function inForm(
  character: CharacterWithScores,
  form: MonsterContent,
): CharacterWithScores {
  const speeds = formSpeeds(form);
  return {
    ...character,
    ac: form.ac,
    speed: speeds.walk ?? 0,
    climb_speed: speeds.climb ?? 0,
    swim_speed: speeds.swim ?? 0,
    fly_speed: speeds.fly ?? 0,
    burrow_speed: speeds.burrow ?? 0,
    size: form.size,
    // Polymorph replaces every score; Wild Shape keeps the mind (decision 0069).
    ability_scores: formScores(
      character,
      form,
      character.transformation?.kind === "polymorph" ? ALL : PHYSICAL,
    ),
  };
}

/**
 * Stored scores are base scores with the background's split added on top;
 * the base is set so the final scores named equal the form's.
 */
function formScores(
  character: CharacterWithScores,
  form: MonsterContent,
  abilities: readonly Ability[],
) {
  const scores = character.ability_scores;
  if (!scores) return scores;
  const final = finalAbilityScores(
    scores,
    scores.background_bonus_primary,
    scores.background_bonus_secondary,
  );
  const next = { ...scores };
  for (const a of abilities) next[a] = form.scores[a] - (final[a] - scores[a]);
  return next;
}

/** "1d6+2" → dice and modifier. */
function parseDamage(dice: string) {
  const m = /^(\d+)d(\d+)\s*([+-]\s*\d+)?$/.exec(dice.replace(/\s+/g, ""));
  if (!m) return null;
  const mod = m[3] as string | undefined;
  return { count: Number(m[1]), sides: Number(m[2]), mod: mod ? Number(mod) : 0 };
}

/** The form's attacks, as attack rows. */
export function formAttacks(
  form: MonsterContent,
  characterId: string,
): CharacterAttack[] {
  return form.actions.flatMap((a) => {
    const damage = a.damageDice ? parseDamage(a.damageDice) : null;
    if (a.attackBonus === undefined || !damage) return [];
    return [
      {
        id: `form:${form.key}:${a.name}`,
        character_id: characterId,
        name: `${a.name} (${form.name})`,
        attack_modifier: a.attackBonus,
        dice_count: damage.count,
        dice_sides: damage.sides,
        damage_modifier: damage.mod,
        damage_type: a.damageType ?? "",
        is_ranged: /Ranged Attack/i.test(a.desc),
        is_spell: false,
        is_finesse: false,
        is_thrown: false,
        is_light: false,
        mastery: null,
        versatile_sides: null,
        notes: a.desc,
        derived: true,
      },
    ];
  });
}

/**
 * What shape-shifting writes: the form as a Wild Shape transformation
 * (decision 0053), and Temporary HP equal to the Druid level (R1c).
 */
export function shapeShiftUpdate(
  character: Pick<CharacterWithScores, "hp_temp">,
  formKey: string,
  druidLevel: number,
  by: string | null,
  at: string = new Date().toISOString(),
): { transformation: Transformation; hp_temp: number } {
  return {
    transformation: { kind: "wild_shape", form: formKey, started_at: at, by },
    hp_temp: Math.max(character.hp_temp, druidLevel),
  };
}
