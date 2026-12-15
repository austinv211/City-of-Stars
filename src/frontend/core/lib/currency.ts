/**
 * A campaign's money (decisions 0028, 0041). Every amount is a whole number
 * of the currency's smallest denomination, never a decimal. Rules prices
 * stay in D&D coins and are converted through `gpValue`.
 */

export interface Denomination {
  id: string;
  name: string;
  symbol: string;
  /** Worth in the smallest denomination, which is worth 1. */
  value: number;
  /** Change is never given in this coin (D&D's electrum). */
  noChange?: boolean;
}

export interface Currency {
  /** `coins` counts each denomination; `decimal` keeps one balance. */
  kind: "coins" | "decimal";
  name: string;
  /** What 1 GP is worth, in the smallest denomination. */
  gpValue: number;
  /** Write `1,500 cr` rather than `cr1,500`. */
  symbolAfter?: boolean;
  /** Largest first. */
  denominations: Denomination[];
}

/** A count per denomination id. Denominations it doesn't hold are absent. */
export type Wallet = Record<string, number>;

export const DND_COINS: Currency = {
  kind: "coins",
  name: "D&D coins",
  gpValue: 100,
  symbolAfter: true,
  denominations: [
    { id: "pp", name: "Platinum", symbol: "PP", value: 1000 },
    { id: "gp", name: "Gold", symbol: "GP", value: 100 },
    { id: "ep", name: "Electrum", symbol: "EP", value: 50, noChange: true },
    { id: "sp", name: "Silver", symbol: "SP", value: 10 },
    { id: "cp", name: "Copper", symbol: "CP", value: 1 },
  ],
};

export const CURRENCY_PRESETS = {
  /** Decision 0029: 1 GP = $100. */
  dollars: {
    kind: "decimal",
    name: "Dollars",
    gpValue: 10_000,
    denominations: [
      { id: "usd", name: "Dollar", symbol: "$", value: 100 },
      { id: "cent", name: "Cent", symbol: "¢", value: 1 },
    ],
  },
  credits: {
    kind: "decimal",
    name: "Credits",
    gpValue: 10,
    symbolAfter: true,
    denominations: [{ id: "cr", name: "Credit", symbol: "cr", value: 1 }],
  },
} satisfies Record<string, Currency>;

/** Why a currency can't be used, or null when it can. */
export function validateCurrency(c: Currency): string | null {
  if (!c.name.trim()) return "Give the currency a name.";
  if (c.denominations.length === 0) return "Add at least one denomination.";
  if (!Number.isInteger(c.gpValue) || c.gpValue < 1) return "Say what 1 GP is worth.";
  if (!c.denominations.some((d) => d.value === 1)) {
    return "One denomination must be the smallest, worth 1.";
  }
  const symbols = new Set(c.denominations.map((d) => d.symbol.trim()));
  const ids = new Set(c.denominations.map((d) => d.id));
  if (symbols.size !== c.denominations.length || ids.size !== c.denominations.length) {
    return "Two denominations have the same symbol.";
  }
  return null;
}

const smallest = (c: Currency): Denomination =>
  c.denominations.find((d) => d.value === 1) ??
  c.denominations[c.denominations.length - 1];

const denomination = (c: Currency, id: string): Denomination | undefined =>
  c.denominations.find((d) => d.id === id);

/** Drop denominations the wallet no longer holds. */
function tidy(w: Wallet): Wallet {
  return Object.fromEntries(Object.entries(w).filter(([, n]) => n > 0));
}

export function walletValue(w: Wallet, c: Currency): number {
  return Object.entries(w).reduce(
    (sum, [id, n]) => sum + n * (denomination(c, id)?.value ?? 0),
    0,
  );
}

/** A value as a wallet: one balance, or the largest coins first. */
export function walletOf(value: number, c: Currency): Wallet {
  if (c.kind === "decimal") return tidy({ [smallest(c).id]: value });
  const out: Wallet = {};
  let left = value;
  for (const d of c.denominations) {
    if (d.noChange) continue;
    const n = Math.floor(left / d.value);
    out[d.id] = n;
    left -= n * d.value;
  }
  return tidy(out);
}

/** Adds `amount` of a denomination; a decimal currency keeps one balance. */
export function addMoney(
  w: Wallet,
  amount: number,
  denomId: string,
  c: Currency,
): Wallet {
  const value = amount * (denomination(c, denomId)?.value ?? 0);
  if (c.kind === "decimal") return walletOf(walletValue(w, c) + value, c);
  return tidy({ ...w, [denomId]: (w[denomId] ?? 0) + amount });
}

/** Coins in the order they're spent: the named one, smaller ones, then larger. */
function payingOrder(c: Currency, denomId: string): Denomination[] {
  const at = Math.max(
    0,
    c.denominations.findIndex((d) => d.id === denomId),
  );
  const named = c.denominations.slice(at, at + 1);
  return named.concat(
    c.denominations.slice(at + 1),
    c.denominations.slice(0, at).reverse(),
  );
}

/**
 * Spends `amount` of a denomination, or null when the wallet can't cover it.
 * Coins are paid in `payingOrder`; change comes back in the largest coins.
 */
export function spendMoney(
  w: Wallet,
  amount: number,
  denomId: string,
  c: Currency,
): Wallet | null {
  const cost = amount * (denomination(c, denomId)?.value ?? 0);
  if (cost > walletValue(w, c)) return null;
  if (c.kind === "decimal") return walletOf(walletValue(w, c) - cost, c);
  const out: Wallet = { ...w };
  let left = cost;
  for (const d of payingOrder(c, denomId)) {
    if (left <= 0) break;
    const used = Math.min(out[d.id] ?? 0, Math.ceil(left / d.value));
    out[d.id] = (out[d.id] ?? 0) - used;
    left -= used * d.value;
  }
  const change = walletOf(-left, c);
  for (const [id, n] of Object.entries(change)) out[id] = (out[id] ?? 0) + n;
  return tidy(out);
}

/** Fraction digits a decimal currency shows: 2 for dollars and cents. */
function fractionDigits(c: Currency): number {
  return Math.round(Math.log10(c.denominations[0].value));
}

/**
 * A typed amount in the smallest denomination, or null when it isn't one.
 * Decimal currencies take their main unit (`12.50`); coins take whole counts.
 */
export function parseAmount(text: string, c: Currency): number | null {
  const clean = text.replace(/[^\d.,-]/g, "").replace(/,/g, "");
  if (!/^\d+(\.\d+)?$/.test(clean)) return null;
  if (c.kind === "coins") return clean.includes(".") ? null : Number(clean);
  const digits = fractionDigits(c);
  const [whole, fraction = ""] = clean.split(".");
  if (fraction.length > digits) return null;
  return (
    Number(whole) * c.denominations[0].value + Number(fraction.padEnd(digits, "0") || 0)
  );
}

const number = (n: number, digits = 0) =>
  n.toLocaleString("en-US", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });

const withSymbol = (amount: string, symbol: string, c: Currency) =>
  c.symbolAfter ? `${amount} ${symbol}` : `${symbol}${amount}`;

/** "$1,427.50", "$1,500", or coins largest first: "1 PP · 23 GP". */
export function formatMoney(w: Wallet, c: Currency): string {
  if (c.kind === "decimal") {
    const main = c.denominations[0];
    const value = walletValue(w, c);
    const digits = value % main.value === 0 ? 0 : fractionDigits(c);
    return withSymbol(number(value / main.value, digits), main.symbol, c);
  }
  const held = c.denominations.filter((d) => (w[d.id] ?? 0) > 0);
  if (held.length === 0) {
    const gp = c.denominations.find((d) => d.value === c.gpValue) ?? c.denominations[0];
    return withSymbol("0", gp.symbol, c);
  }
  return held.map((d) => withSymbol(number(w[d.id]), d.symbol, c)).join(" · ");
}

const RULES_PRICE = /(\d[\d,]*)\s*(PP|GP|EP|SP|CP)\b/g;

/** The rules' own coins, whatever the DM named them. */
export function usesDndCoins(c: Currency): boolean {
  return (
    c.kind === "coins" &&
    c.gpValue === DND_COINS.gpValue &&
    c.denominations.length === DND_COINS.denominations.length &&
    DND_COINS.denominations.every((d, i) => {
      const own = c.denominations[i];
      return own.id === d.id && own.value === d.value && own.symbol === d.symbol;
    })
  );
}

/** Rules text with every D&D price shown in the campaign's currency. */
export function formatPrices(text: string, c: Currency): string {
  if (usesDndCoins(c)) return text;
  return text.replace(RULES_PRICE, (_, amount: string, coin: string) => {
    const copper =
      Number(amount.replace(/,/g, "")) *
      (denomination(DND_COINS, coin.toLowerCase())?.value ?? 0);
    return formatMoney(
      walletOf(Math.round((copper * c.gpValue) / DND_COINS.gpValue), c),
      c,
    );
  });
}

/**
 * Starting gold as a wallet: in the denomination worth exactly 1 GP when the
 * currency has one, otherwise the largest denominations first.
 */
export function startingMoney(gp: number, c: Currency): Wallet {
  const gpCoin =
    c.kind === "coins" ? c.denominations.find((d) => d.value === c.gpValue) : undefined;
  return gpCoin ? tidy({ [gpCoin.id]: gp }) : walletOf(gp * c.gpValue, c);
}

/** A wallet in another currency, by value through GP, rounded down. */
export function convertWallet(w: Wallet, from: Currency, to: Currency): Wallet {
  if (from === to) return tidy(w);
  return walletOf(Math.floor((walletValue(w, from) * to.gpValue) / from.gpValue), to);
}
