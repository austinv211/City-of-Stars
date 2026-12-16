import { describe, expect, it } from "vitest";
import { CURRENCY_PRESETS, DND_COINS } from "@/core/lib/currency";
import { startingKit } from "./startingMoney";

const equipment = [
  { value: "Longsword", amount: 1, source: "class" },
  { value: "Arrow", amount: 20, source: "class" },
  { value: "gp", amount: 11, source: "class" },
  { value: "Arrow", amount: 10, source: "background" },
  { value: "gp", amount: 50, source: "background" },
];

describe("starting kit", () => {
  it("R15: class and background gold add up as money, never as an item", () => {
    const { wallet, items } = startingKit(equipment, DND_COINS);
    expect(wallet).toEqual({ gp: 61 });
    expect([...items.keys()]).not.toContain("Gold Pieces");
    expect([...items.keys()]).not.toContain("gp");
  });

  it("R15: items keep their totals", () => {
    const { items } = startingKit(equipment, DND_COINS);
    expect(Object.fromEntries(items)).toEqual({ Longsword: 1, Arrow: 30 });
  });

  it("R15: in a Dollars campaign the gold arrives as dollars", () => {
    const { wallet } = startingKit(equipment, CURRENCY_PRESETS.dollars);
    expect(wallet).toEqual({ cent: 610_000 });
  });

  it("R15: a kit with no gold gives an empty wallet", () => {
    const { wallet } = startingKit(
      [{ value: "Shield", amount: 1, source: "class" }],
      DND_COINS,
    );
    expect(wallet).toEqual({});
  });
});
