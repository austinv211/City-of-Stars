import { supabase } from "@/lib/supabase";
import { useAuth } from "@/core/context/AuthContext";
// The dice system is app-wide but lives in the encounter feature (see QuickRolls).
import { useDice } from "@/features/encounter/context/DiceContext";

export { useHitDiceRoll, type HitDiceRoll } from "@/features/characters/hooks/useHitDiceRoll";

/** A d20 saving throw a character makes for an add-on. */
export interface SaveRoll {
  campaignId: string;
  encounterId: string | null;
  characterName: string;
  /** What the roll log calls it, such as "Wisdom save to stop feeding". */
  label: string;
  modifier: number;
  disadvantage: boolean;
}

/**
 * Rolls a saving throw in the app, or takes the face of table dice, and
 * puts it in the roll log either way, as the usual roll prompt does.
 * Each resolves to the total.
 */
export function useSaveRoll() {
  const { rollPool } = useDice();
  const { user } = useAuth();
  return {
    roll: (s: SaveRoll) =>
      rollPool({
        campaignId: s.campaignId,
        encounterId: s.encounterId,
        characterName: s.characterName,
        pool: [{ sides: 20, count: 1 }],
        modifier: s.modifier,
        advantage: false,
        disadvantage: s.disadvantage,
        rollType: s.label,
        context: { kind: "save" },
      }),
    table: async (s: SaveRoll, face: number) => {
      const total = face + s.modifier;
      if (user) {
        await supabase.from("dice_rolls").insert({
          campaign_id: s.campaignId,
          encounter_id: s.encounterId,
          user_id: user.id,
          character_name: s.characterName,
          dice_type: "1d20",
          result: face,
          modifier: s.modifier,
          total,
          roll_type: `${s.label} (table dice)`,
          context: { kind: "save" },
        });
      }
      return total;
    },
  };
}
