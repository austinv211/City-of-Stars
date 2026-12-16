import { describe, expect, it } from "vitest";
import { checkDice } from "./diceInput";

describe("checkDice", () => {
  it("R5: a fixed amount is accepted with its value", () => {
    expect(checkDice("2")).toEqual({ ok: true, min: 2, max: 2, label: "Always 2" });
  });

  it("R5: dice show the range they can roll", () => {
    expect(checkDice("1d6")).toEqual({ ok: true, min: 1, max: 6, label: "Rolls 1–6" });
    expect(checkDice("d4")).toMatchObject({ ok: true, min: 1, max: 4 });
    expect(checkDice(" 2d6 ")).toMatchObject({ ok: true, min: 2, max: 12 });
  });

  it("R5: a modifier moves the range", () => {
    expect(checkDice("1d4+1")).toMatchObject({
      ok: true,
      min: 2,
      max: 5,
      label: "Rolls 2–5",
    });
    expect(checkDice("1d6-1")).toMatchObject({ ok: true, min: 0, max: 5 });
  });

  it("R5: anything else is explained with an example", () => {
    for (const bad of ["", "abc", "1d", "d0", "1d6+", "2.5", "1d6 + 1d4"]) {
      expect(checkDice(bad)).toEqual({
        ok: false,
        label: "Type a number or dice, like 2, 1d6 or 1d4+1",
      });
    }
  });

  it("R5: more than 100 dice is refused, as the database refuses it", () => {
    expect(checkDice("101d6")).toMatchObject({ ok: false });
  });
});
