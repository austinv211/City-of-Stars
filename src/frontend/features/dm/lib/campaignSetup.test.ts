import { describe, expect, it } from "vitest";
import { CURRENCY_PRESETS, DND_COINS } from "@/core/lib/currency";
import {
  choiceFor,
  currencyChoice,
  moneyExample,
  type CustomMoney,
  type MoneyChoice,
} from "./campaignSetup";

/** R17 (decision 0040): the Money step turns a choice into a currency. */

const custom = (over: Partial<CustomMoney> = {}): MoneyChoice => ({
  kind: "custom",
  custom: { name: "Crowns", symbol: "cr", gpValue: "12", ...over },
});

describe("currencyChoice", () => {
  it("R17: D&D coins is the default and the rules' own coins", () => {
    expect(currencyChoice({ kind: "dnd" })).toEqual({ currency: DND_COINS });
  });

  it("R17: presets give the preset currency", () => {
    expect(currencyChoice({ kind: "dollars" })).toEqual({
      currency: CURRENCY_PRESETS.dollars,
    });
    expect(currencyChoice({ kind: "credits" })).toEqual({
      currency: CURRENCY_PRESETS.credits,
    });
  });

  it("R17: a custom currency is one coin worth what the DM says 1 GP is", () => {
    const { currency } = currencyChoice(custom());
    expect(currency).toMatchObject({
      kind: "coins",
      name: "Crowns",
      gpValue: 12,
      symbolAfter: true,
      denominations: [{ id: "coin", name: "Crowns", symbol: "cr", value: 1 }],
    });
  });

  it.each([
    [{ name: " " }, "Give the money a name."],
    [{ symbol: "" }, "Give it a short symbol, like cr."],
    [{ gpValue: "1.5" }, "Type a whole number, like 10."],
    [{ gpValue: "0" }, "Type a whole number, like 10."],
    [{ gpValue: "ten" }, "Type a whole number, like 10."],
  ])(
    "R17: a custom currency that can't be used says why in plain words (%o)",
    (over, error) => {
      expect(currencyChoice(custom(over))).toEqual({ error });
    },
  );
});

describe("moneyExample", () => {
  it("R17: shows a Longsword and a Fighter's starting gold in the chosen money", () => {
    expect(moneyExample(DND_COINS)).toEqual({ longsword: "15 GP", fighter: "155 GP" });
    expect(moneyExample(CURRENCY_PRESETS.dollars)).toEqual({
      longsword: "$1,500",
      fighter: "$15,500",
    });
    const crowns = currencyChoice(custom()).currency ?? DND_COINS;
    expect(moneyExample(crowns)).toEqual({
      longsword: "180 cr",
      fighter: "1,860 cr",
    });
  });
});

describe("choiceFor", () => {
  it("R19: a stored currency opens on its own choice, so it round-trips", () => {
    expect(choiceFor(DND_COINS)).toEqual({ kind: "dnd" });
    expect(choiceFor(CURRENCY_PRESETS.dollars)).toEqual({ kind: "dollars" });
    const crowns = currencyChoice(custom()).currency ?? DND_COINS;
    expect(choiceFor(crowns)).toEqual(custom());
    expect(currencyChoice(choiceFor(crowns)).currency).toEqual(crowns);
  });
});
