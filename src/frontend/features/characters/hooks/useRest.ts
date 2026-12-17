import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { abilityModifier, finalAbilityScores } from "../types/character.types";
import { CLASSES } from "../data/dnd2024.constants";
import type { CharacterWithScores } from "../types/character.types";
import { longRestChanges } from "../lib/rests";
import { shortRestUses, WILD_SHAPE } from "../lib/wildShapeRules";
import { restMechanics } from "@/core/lib/mechanicsApi";
import { useRestHooks, useRestLimit } from "@/core/addons/useAddOnHooks";
import { useHitDiceRoll } from "./useHitDiceRoll";

// Campaign rest triggers (R5). A failure mustn't leave the rest half-done.
async function runRestTriggers(characterId: string, kind: "short" | "long"): Promise<void> {
  try {
    await restMechanics(characterId, kind);
  } catch (e) {
    console.error("[rest] campaign triggers failed:", e);
  }
}

// Reset `current` to `max` for every resource whose recharge matches the rest type.
// Done row-by-row because PostgREST can't set a column to another column's value.
// Wild Shape is the exception: a Short Rest gives back one use (2024 rules, R1e).
async function restoreResources(characterId: string, kind: "short" | "long"): Promise<void> {
  const recharges = kind === "long" ? ["short_rest", "long_rest"] : ["short_rest"];
  const { data } = await supabase
    .from("character_resources")
    .select("id, name, current, max, recharge")
    .eq("character_id", characterId)
    .or(`recharge.in.(${recharges.join(",")}),name.eq.${WILD_SHAPE}`)
    .overrideTypes<{ id: string; name: string; current: number; max: number }[], { merge: false }>();
  for (const r of data ?? []) {
    const current =
      kind === "short" && r.name === WILD_SHAPE ? shortRestUses(r.current, r.max) : r.max;
    await supabase.from("character_resources").update({ current }).eq("id", r.id);
  }
}

export function useRest(
  character: CharacterWithScores,
  onSlotsLongRest: () => Promise<void>,
  onSlotsShortRest?: () => Promise<void>,
) {
  const [resting, setResting] = useState(false);
  const tellAddOns = useRestHooks();
  const rollHitDice = useHitDiceRoll();
  // An add-on can say this character's rests heal nothing (decision 0079).
  const { reason: limit, checking, check } = useRestLimit(character.campaign_id, character.id);
  // Add-ons hear about each rest after the campaign triggers (R1).
  const afterRest = (kind: "short" | "long") =>
    character.campaign_id
      ? tellAddOns({ campaignId: character.campaign_id, characterId: character.id, kind })
      : Promise.resolve();

  const scores = character.ability_scores;
  const base = scores ?? { strength:10, dexterity:10, constitution:10, intelligence:10, wisdom:10, charisma:10 };
  const final = finalAbilityScores(base, scores?.background_bonus_primary, scores?.background_bonus_secondary);
  const conMod = abilityModifier(final.constitution);
  const classData = CLASSES.find((c) => c.name === character.class);
  const hitDie = classData?.hitDie ?? 8;
  const isWarlock = character.class.toLowerCase() === "warlock";

  // Resolves to whether an add-on kept the rest from healing.
  async function longRest(): Promise<boolean> {
    setResting(true);
    const limited = await check();
    await supabase
      .from("characters")
      .update(longRestChanges(character, { heals: !limited }))
      .eq("id", character.id);
    // Restore every resource that recharges on a short or long rest.
    await restoreResources(character.id, "long");
    await runRestTriggers(character.id, "long");
    await afterRest("long");
    await onSlotsLongRest();
    setResting(false);
    return limited !== null;
  }

  // Short Rest: spend Hit Point Dice to heal. Warlocks also recover all spell slots.
  // Resolves to the HP healed and the dice spent.
  async function shortRest(diceToSpend: number): Promise<{ healed: number; spent: number }> {
    // Limited, the rest spends no dice but still resets what it resets.
    if (diceToSpend <= 0 && !limit) return { healed: 0, spent: 0 };
    setResting(true);
    const limited = await check();

    const currentHitDice = character.hit_dice_current ?? 0;
    const toSpend = limited ? 0 : Math.min(diceToSpend, currentHitDice);
    // On the dice roller, in one throw (decision 0088).
    const healed =
      toSpend > 0
        ? await rollHitDice({
            campaignId: character.campaign_id,
            characterName: character.name,
            count: toSpend,
            hitDie,
            conMod,
          })
        : 0;

    const newHp = Math.min(character.hp_max ?? 0, (character.hp_current ?? 0) + healed);
    const newHitDiceCurrent = Math.max(0, currentHitDice - toSpend);

    await supabase.from("characters").update({
      hp_current: newHp,
      hit_dice_current: newHitDiceCurrent,
    }).eq("id", character.id);

    // Restore short-rest resources and run the campaign's short rest triggers.
    await restoreResources(character.id, "short");
    await runRestTriggers(character.id, "short");
    await afterRest("short");

    // Pact Magic slots come back on a Short Rest.
    if (isWarlock && onSlotsShortRest) {
      await onSlotsShortRest();
    }

    setResting(false);
    return { healed, spent: toSpend };
  }

  return { longRest, shortRest, resting, hitDie, conMod, limit, checking, checkLimit: check };
}
