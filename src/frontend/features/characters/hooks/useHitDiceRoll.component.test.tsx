import { renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { PoolRollOptions } from "@/features/encounter/context/DiceContext";
import { useHitDiceRoll } from "./useHitDiceRoll";

const rollPool = vi.hoisted(() =>
  vi.fn((o: PoolRollOptions) => Promise.resolve(o.totalOf?.([1, 4]) ?? 0)),
);
vi.mock("@/features/encounter/context/DiceContext", () => ({
  useDice: () => ({ rollPool }),
}));

/** Plan sheet-addon-polish R4; decision 0088. */
describe("useHitDiceRoll", () => {
  it("R4: Hit Dice go through the dice roller, logged, and resolve to the HP healed", async () => {
    const { result } = renderHook(() => useHitDiceRoll());
    const healed = await result.current({
      campaignId: "c",
      characterName: "Isolde",
      count: 2,
      hitDie: 10,
      conMod: -2,
    });
    expect(healed).toBe(3); // max(1, 1-2) + max(1, 4-2)
    expect(rollPool).toHaveBeenCalledWith(
      expect.objectContaining({
        campaignId: "c",
        characterName: "Isolde",
        pool: [{ sides: 10, count: 2 }],
        modifier: -4,
        rollType: "Hit Dice",
      }),
    );
    expect(rollPool.mock.calls[0][0].record).not.toBe(false);
  });
});
