import { describe, expect, it } from "vitest";
import {
  addMoney,
  convertWallet,
  CURRENCY_PRESETS,
  DND_COINS,
  formatMoney,
  formatPrices,
  parseAmount,
  spendMoney,
  startingMoney,
  validateCurrency,
  walletValue,
  type Currency,
} from "./currency";

const DOLLARS = CURRENCY_PRESETS.dollars;
const CREDITS = CURRENCY_PRESETS.credits;

/** A custom coin currency, to prove nothing is special-cased to D&D. */
const CROWNS: Currency = {
  kind: "coins",
  name: "Crowns",
  gpValue: 12,
  symbolAfter: true,
  denominations: [
    { id: "crown", name: "Crown", symbol: "cr", value: 12 },
    { id: "penny", name: "Penny", symbol: "p", value: 1 },
  ],
};

describe("currency definitions", () => {
  it("R12: D&D coins are CP 1, SP 10, EP 50, GP 100, PP 1000, worth 100 per GP", () => {
    expect(DND_COINS.kind).toBe("coins");
    expect(DND_COINS.gpValue).toBe(100);
    expect(
      Object.fromEntries(DND_COINS.denominations.map((d) => [d.id, d.value])),
    ).toEqual({
      pp: 1000,
      gp: 100,
      ep: 50,
      sp: 10,
      cp: 1,
    });
  });

  it("R16: the Dollars preset is $ and ¢ at 1 GP = $100 (decision 0029)", () => {
    expect(DOLLARS.kind).toBe("decimal");
    expect(DOLLARS.denominations.map((d) => [d.symbol, d.value])).toEqual([
      ["$", 100],
      ["¢", 1],
    ]);
    expect(DOLLARS.gpValue).toBe(10_000);
  });

  it("R12: every preset and D&D coins pass validation", () => {
    for (const c of [DND_COINS, ...Object.values(CURRENCY_PRESETS)]) {
      expect(validateCurrency(c)).toBeNull();
    }
  });

  it("R12: validation explains a currency it can't use", () => {
    expect(validateCurrency({ ...CROWNS, name: " " })).toMatch(/name/i);
    expect(validateCurrency({ ...CROWNS, denominations: [] })).toMatch(/denomination/i);
    expect(validateCurrency({ ...CROWNS, gpValue: 0 })).toMatch(/GP/);
    expect(
      validateCurrency({
        ...CROWNS,
        denominations: [{ id: "crown", name: "Crown", symbol: "cr", value: 12 }],
      }),
    ).toMatch(/smallest/i);
    expect(
      validateCurrency({
        ...CROWNS,
        denominations: [
          { id: "a", name: "A", symbol: "a", value: 1 },
          { id: "b", name: "B", symbol: "a", value: 1 },
        ],
      }),
    ).toMatch(/same/i);
  });
});

describe("wallets", () => {
  it("R14: a wallet's value is the sum of each count times its denomination", () => {
    expect(walletValue({ pp: 1, gp: 23, sp: 4, cp: 12 }, DND_COINS)).toBe(3352);
    expect(walletValue({}, DND_COINS)).toBe(0);
    expect(walletValue({ cent: 142_750 }, DOLLARS)).toBe(142_750);
  });

  it("R14: adding D&D coins adds to that coin's count", () => {
    expect(addMoney({ gp: 2 }, 5, "gp", DND_COINS)).toEqual({ gp: 7 });
    expect(addMoney({}, 3, "sp", DND_COINS)).toEqual({ sp: 3 });
  });

  it("R14: adding to a decimal currency keeps one balance in its smallest unit", () => {
    expect(addMoney({ cent: 150 }, 1500, "cent", DOLLARS)).toEqual({ cent: 1650 });
  });

  it("R14: spending uses the named coin first", () => {
    expect(spendMoney({ pp: 1, gp: 23, sp: 4, cp: 12 }, 15, "gp", DND_COINS)).toEqual({
      pp: 1,
      gp: 8,
      sp: 4,
      cp: 12,
    });
  });

  it("R14: then smaller coins, then breaks a larger one, change in the largest coins but never EP", () => {
    // 30 GP: all 23 GP, then 4 SP and 12 CP, then the PP; 352 CP change.
    // Coins that run out leave the wallet rather than sitting at 0.
    expect(spendMoney({ pp: 1, gp: 23, sp: 4, cp: 12 }, 30, "gp", DND_COINS)).toEqual({
      gp: 3,
      sp: 5,
      cp: 2,
    });
  });

  it("R14: a spend larger than the wallet is refused, not partly made", () => {
    expect(spendMoney({ gp: 1 }, 2, "gp", DND_COINS)).toBeNull();
    expect(spendMoney({ cent: 99 }, 100, "cent", DOLLARS)).toBeNull();
  });

  it("R14: spending a decimal currency takes it from the one balance", () => {
    expect(spendMoney({ cent: 1_427_450 }, 150_000, "cent", DOLLARS)).toEqual({
      cent: 1_277_450,
    });
  });

  it("R14: amounts are typed in the main unit and stored in the smallest", () => {
    expect(parseAmount("12.50", DOLLARS)).toBe(1250);
    expect(parseAmount("$1,500", DOLLARS)).toBe(150_000);
    expect(parseAmount("0.005", DOLLARS)).toBeNull();
    expect(parseAmount("-3", DOLLARS)).toBeNull();
    expect(parseAmount("abc", DOLLARS)).toBeNull();
    expect(parseAmount("15", DND_COINS)).toBe(15);
    expect(parseAmount("1.5", DND_COINS)).toBeNull();
  });
});

describe("showing money", () => {
  it("R14: D&D coins read largest first and skip empty coins", () => {
    expect(formatMoney({ pp: 1, gp: 23, ep: 0, sp: 4, cp: 12 }, DND_COINS)).toBe(
      "1 PP · 23 GP · 4 SP · 12 CP",
    );
    expect(formatMoney({}, DND_COINS)).toBe("0 GP");
  });

  it("R14: a decimal currency reads as one balance", () => {
    expect(formatMoney({ cent: 142_750 }, DOLLARS)).toBe("$1,427.50");
    expect(formatMoney({ cent: 150_000 }, DOLLARS)).toBe("$1,500");
    expect(formatMoney({}, DOLLARS)).toBe("$0");
  });

  it("R12: a currency can put its symbol after the number", () => {
    expect(formatMoney({ cr: 1500 }, CREDITS)).toBe("1,500 cr");
    expect(formatMoney({ crown: 2, penny: 5 }, CROWNS)).toBe("2 cr · 5 p");
  });
});

describe("rules prices", () => {
  it("R13: D&D coins show rules prices as written", () => {
    expect(formatPrices("Studded Leather Armor, and 11 GP", DND_COINS)).toBe(
      "Studded Leather Armor, and 11 GP",
    );
  });

  it("R13: other currencies convert every GP, SP, CP, EP and PP amount", () => {
    expect(formatPrices("Scimitar, Shortsword, and 11 GP", DOLLARS)).toBe(
      "Scimitar, Shortsword, and $1,100",
    );
    expect(formatPrices("1,500 GP", DOLLARS)).toBe("$150,000");
    expect(formatPrices("5 SP · 2 CP", DOLLARS)).toBe("$50 · $2");
    expect(formatPrices("1 PP", DOLLARS)).toBe("$1,000");
    expect(formatPrices("25 GP", CROWNS)).toBe("25 cr");
    expect(formatPrices("5 SP", CROWNS)).toBe("6 p");
  });

  it("R13: D&D coins loaded from the database, or renamed, still show prices as written", () => {
    const loaded = JSON.parse(
      JSON.stringify({ ...DND_COINS, name: "Coin" }),
    ) as Currency;
    expect(formatPrices("11 GP", loaded)).toBe("11 GP");
  });

  it("R13: text without a price is untouched", () => {
    expect(formatPrices("A Longsword and a Shield", DOLLARS)).toBe(
      "A Longsword and a Shield",
    );
    expect(formatPrices("", DOLLARS)).toBe("");
  });
});

describe("starting money", () => {
  it("R15: with D&D coins, starting gold stays as GP", () => {
    expect(startingMoney(155, DND_COINS)).toEqual({ gp: 155 });
  });

  it("R15: a decimal currency gets the converted balance", () => {
    expect(startingMoney(155, DOLLARS)).toEqual({ cent: 1_550_000 });
    expect(formatMoney(startingMoney(155, DOLLARS), DOLLARS)).toBe("$15,500");
  });

  it("R15: a coin currency without a GP-sized coin fills the largest coins first", () => {
    // 2 GP = 24 pennies = 2 crowns.
    expect(startingMoney(2, CROWNS)).toEqual({ crown: 2 });
  });
});

describe("changing a campaign's currency", () => {
  it("R19: a wallet converts by value through GP, rounded down", () => {
    expect(convertWallet({ gp: 142 }, DND_COINS, DOLLARS)).toEqual({ cent: 1_420_000 });
    expect(convertWallet({ cent: 1_420_050 }, DOLLARS, DND_COINS)).toEqual({
      pp: 14,
      gp: 2,
    });
    // 7 CP is $7 = 700 cents.
    expect(convertWallet({ cp: 7 }, DND_COINS, DOLLARS)).toEqual({ cent: 700 });
    // 99 cents is under 1 CP, so it rounds down to nothing.
    expect(convertWallet({ cent: 99 }, DOLLARS, DND_COINS)).toEqual({});
  });

  it("R19: converting to the same currency changes nothing", () => {
    const wallet = { pp: 1, gp: 23, sp: 4, cp: 12 };
    expect(convertWallet(wallet, DND_COINS, DND_COINS)).toEqual(wallet);
  });
});
