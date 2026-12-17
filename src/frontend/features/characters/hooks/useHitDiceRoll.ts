import { useCallback } from "react";
// The dice system is app-wide but lives in the encounter feature (see QuickRolls).
import { useDice } from "@/features/encounter/context/DiceContext";
import { healedBy } from "../lib/hitDice";

export interface HitDiceRoll {
  campaignId: string;
  characterName: string;
  count: number;
  hitDie: number;
  conMod: number;
  /** What the roll log calls it; "Hit Dice" unless said. */
  label?: string;
}

/**
 * Throws Hit Dice on the dice roller, in one throw, shown, broadcast and
 * logged like any roll; resolves to the HP they heal (decision 0088).
 */
export function useHitDiceRoll() {
  const { rollPool } = useDice();
  return useCallback(
    (r: HitDiceRoll) =>
      rollPool({
        campaignId: r.campaignId,
        encounterId: null,
        characterName: r.characterName,
        pool: [{ sides: r.hitDie, count: r.count }],
        modifier: r.count * r.conMod,
        advantage: false,
        disadvantage: false,
        rollType: r.label ?? "Hit Dice",
        context: { kind: "other" },
        totalOf: (faces) => healedBy(faces, r.conMod),
      }),
    [rollPool],
  );
}
