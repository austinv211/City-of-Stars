import {
  addMoney,
  formatMoney,
  parseAmount,
  spendMoney,
  type Currency,
  type Wallet,
} from "@/core/lib/currency";

export type MoneyMode = "spend" | "add";

export interface MoneyChange {
  /** The wallet after the change, or null when it can't be made. */
  next: Wallet | null;
  /** What the preview line says. */
  after: string;
  /** The apply button: "Spend 15 GP", "Add $20". */
  label: string;
}

/** The smallest denomination: typed decimal amounts are counted in it. */
const smallestId = (c: Currency) =>
  (
    c.denominations.find((d) => d.value === 1) ??
    c.denominations[c.denominations.length - 1]
  ).id;

function amountLabel(text: string, count: number | null, denomId: string, c: Currency) {
  if (count === null) return text.trim();
  if (c.kind === "decimal") return formatMoney({ [smallestId(c)]: count }, c);
  const symbol = c.denominations.find((d) => d.id === denomId)?.symbol ?? "";
  return c.symbolAfter ? `${text.trim()} ${symbol}` : `${symbol}${text.trim()}`;
}

/**
 * What the money card would do with the typed amount: for a decimal
 * currency the amount is in its main unit (12.50), for coins it's a count
 * of `denomId`.
 */
export function moneyChange(
  wallet: Wallet,
  c: Currency,
  mode: MoneyMode,
  text: string,
  denomId: string,
): MoneyChange {
  const count = text.trim() === "" ? 0 : parseAmount(text, c);
  const verb = mode === "spend" ? "Spend" : "Add";
  const label = `${verb} ${amountLabel(text, count, denomId, c)}`.trim();
  if (count === null) {
    const example = c.kind === "decimal" ? "12.50" : "15";
    return { next: null, after: `Type an amount like ${example}`, label };
  }
  if (count === 0) return { next: null, after: formatMoney(wallet, c), label };
  const id = c.kind === "decimal" ? smallestId(c) : denomId;
  const next =
    mode === "spend"
      ? spendMoney(wallet, count, id, c)
      : addMoney(wallet, count, id, c);
  return { next, after: next ? formatMoney(next, c) : "Not enough money", label };
}
