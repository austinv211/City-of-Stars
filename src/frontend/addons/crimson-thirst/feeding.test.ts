import { describe, expect, it } from "vitest";
import {
  deepTakes,
  feedLimit,
  limitText,
  stopDc,
  stopWithDisadvantage,
  victimsIn,
} from "./feeding";

describe("feeding (R5, R6)", () => {
  it("R5: the victim's size sets how much a feed can take", () => {
    expect(feedLimit("Tiny")).toBe(1);
    expect(feedLimit("Small")).toBe(1);
    expect(feedLimit("Medium")).toBe(2);
    expect(feedLimit("Large")).toBe(3);
    expect(feedLimit("Gargantuan")).toBe(3);
    expect(limitText(1)).toBe("Light only");
    expect(limitText(3)).toBe("Up to 3 Hunger");
  });

  it("R5: drinking deep takes the rest of the limit, never past Hunger 0", () => {
    expect(deepTakes(3, 3)).toBe(2);
    expect(deepTakes(2, 3)).toBe(1);
    expect(deepTakes(3, 1)).toBe(1);
  });

  it("R6: the stopping save is DC 10 + Hunger, with disadvantage below half HP", () => {
    expect(stopDc(3)).toBe(13);
    expect(stopWithDisadvantage(13, 28)).toBe(true);
    expect(stopWithDisadvantage(14, 28)).toBe(false);
  });

  it("R5: the vampire can't pick themself or someone already down", () => {
    const c = (id: string, hp: number, characterId: string | null = null) => ({
      id,
      name: id,
      size: null,
      hpCurrent: hp,
      characterId,
    });
    expect(
      victimsIn([c("me", 20, "isolde"), c("goblin", 7), c("bandit", 0)], "isolde").map(
        (v) => v.id,
      ),
    ).toEqual(["goblin"]);
  });
});
