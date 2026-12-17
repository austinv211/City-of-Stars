import { describe, expect, it } from "vitest";
import { healedBy } from "./hitDice";

/** Plan sheet-addon-polish R4; decision 0088. */
describe("healedBy", () => {
  it("R4: each Hit Die heals its face + CON, at least 1", () => {
    expect(healedBy([5, 1], 2)).toBe(10);
    expect(healedBy([1, 6], -3)).toBe(4);
    expect(healedBy([], 2)).toBe(0);
  });
});
