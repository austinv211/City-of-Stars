import { describe, expect, it } from "vitest";
import { draftFromNotice } from "./rollRequestDraft";

describe("draftFromNotice (R20)", () => {
  it("R20: a notice naming a check asks its character for that check", () => {
    expect(
      draftFromNotice(
        "Isolde loses control for 1 turn, then WIS check or Unconscious",
        "c1",
      ),
    ).toEqual({ everyone: false, chosen: ["c1"], kind: "check", ability: "wisdom" });
  });

  it("R20: a save stays a save", () => {
    expect(
      draftFromNotice("Make a CON save or gain a level of exhaustion", "c1"),
    ).toMatchObject({
      kind: "save",
      ability: "constitution",
    });
  });

  it("R20: a notice naming no roll just picks the character", () => {
    expect(draftFromNotice("The ritual completes.", "c1")).toEqual({
      everyone: false,
      chosen: ["c1"],
    });
  });
});
