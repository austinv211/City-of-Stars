import {
  CURRENCY_PRESETS,
  DND_COINS,
  formatPrices,
  usesDndCoins,
  type Currency,
} from "@/core/lib/currency";

/** The fields of a custom currency, as typed. */
export interface CustomMoney {
  name: string;
  symbol: string;
  gpValue: string;
}

/** What the DM picked on the Money step of a new campaign (R17). */
export type MoneyChoice =
  { kind: "dnd" | "dollars" | "credits" } | { kind: "custom"; custom: CustomMoney };

export type MoneyKind = MoneyChoice["kind"];

/** The currency, or a plain-word reason it can't be used. */
export interface ChoiceResult {
  currency?: Currency;
  error?: string;
}

const PRESET: Record<Exclude<MoneyKind, "custom">, Currency> = {
  dnd: DND_COINS,
  dollars: CURRENCY_PRESETS.dollars,
  credits: CURRENCY_PRESETS.credits,
};

/**
 * A custom currency is one coin: what the DM calls it, its symbol, and how
 * many of it 1 GP buys. More denominations can come with the settings editor.
 */
export function currencyChoice(choice: MoneyChoice): ChoiceResult {
  if (choice.kind !== "custom") return { currency: PRESET[choice.kind] };
  const name = choice.custom.name.trim();
  const symbol = choice.custom.symbol.trim();
  if (!name) return { error: "Give the money a name." };
  if (!symbol) return { error: "Give it a short symbol, like cr." };
  if (
    !/^\d+$/.test(choice.custom.gpValue.trim()) ||
    Number(choice.custom.gpValue) < 1
  ) {
    return { error: "Type a whole number, like 10." };
  }
  return {
    currency: {
      kind: "coins",
      name,
      gpValue: Number(choice.custom.gpValue),
      symbolAfter: true,
      denominations: [{ id: "coin", name, symbol, value: 1 }],
    },
  };
}

/** The live "how it reads" lines on the Money step. */
export function moneyExample(c: Currency): { longsword: string; fighter: string } {
  return { longsword: formatPrices("15 GP", c), fighter: formatPrices("155 GP", c) };
}

const same = (a: Currency, b: Currency) => JSON.stringify(a) === JSON.stringify(b);

/** The Money step's choice that gives `c`: how a stored currency is edited. */
export function choiceFor(c: Currency): MoneyChoice {
  if (usesDndCoins(c)) return { kind: "dnd" };
  if (same(c, CURRENCY_PRESETS.dollars)) return { kind: "dollars" };
  if (same(c, CURRENCY_PRESETS.credits)) return { kind: "credits" };
  return {
    kind: "custom",
    custom: {
      name: c.name,
      symbol: c.denominations[0].symbol,
      gpValue: String(c.gpValue),
    },
  };
}

/** Whether a choice gives the currency the campaign already has. */
export function sameCurrency(a: Currency, b: Currency): boolean {
  return same(a, b) || (usesDndCoins(a) && usesDndCoins(b));
}

/** "D&D coins", or "Dollars · 1 GP = $100". */
export function currencySummary(c: Currency): string {
  return usesDndCoins(c)
    ? "D&D coins"
    : `${c.name} · 1 GP = ${formatPrices("1 GP", c)}`;
}
