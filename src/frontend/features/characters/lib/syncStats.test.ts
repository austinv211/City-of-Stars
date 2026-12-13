import { describe, expect, it } from "vitest";
import { emptyCharacter } from "@/lib/ruleset/engine";
import { EMPTY_HOLDINGS } from "./buildSync";
import { planSize, planStats } from "./syncStats";

/** Senses, speeds and size the sheet takes from the build (plan feature-choices). */

describe("planStats", () => {
  it("R13: truesight and blindsight from a pick reach the sheet, and only rise", () => {
    const built = { ...emptyCharacter(), senses: { truesight: 30, blindsight: 10 } };
    expect(planStats(built, EMPTY_HOLDINGS)).toMatchObject({
      truesight: 30,
      blindsight: 10,
    });
    expect(
      planStats(built, { ...EMPTY_HOLDINGS, truesight: 60 }).truesight,
    ).toBeUndefined();
  });
});

describe("planSize", () => {
  it("R2: the picked size is written when the sheet holds another", () => {
    const small = { ...emptyCharacter(), size: "Small" };
    expect(planSize(small, { ...EMPTY_HOLDINGS, size: "Medium" })).toBe("Small");
    expect(planSize(small, { ...EMPTY_HOLDINGS, size: "Small" })).toBeNull();
    expect(
      planSize(emptyCharacter(), { ...EMPTY_HOLDINGS, size: "Medium" }),
    ).toBeNull();
  });
});
