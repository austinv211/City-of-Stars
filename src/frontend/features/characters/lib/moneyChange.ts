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
  /** Why the button is blocked, when `next` is null (decision 0045). */
  blocked?: string;
}

/** The smallest denomination: typed decimal amounts are counted in it. */
const smallestId = (c: Currency) =>
  (
    c.denominations.find((d) => d.value === 1) ??
    c.denominations[c.denominations.length - 1]
  ).id;

function amountLabel(text: string, count: number | null, denomId: string, c: Currency) {
  if (count === null || text.trim() === "") return text.trim();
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
    const hint = `Type an amount like ${example}`;
    return { next: null, after: hint, label, blocked: `${hint}.` };
  }
  if (count === 0) {
    return {
      next: null,
      after: formatMoney(wallet, c),
      label,
      blocked: "Type an amount first.",
    };
  }
  const id = c.kind === "decimal" ? smallestId(c) : denomId;
  const next =
    mode === "spend"
      ? spendMoney(wallet, count, id, c)
      : addMoney(wallet, count, id, c);
  if (next) return { next, after: formatMoney(next, c), label };
  return {
    next,
    after: "Not enough money",
    label,
    blocked: `Not enough money: this character has ${formatMoney(wallet, c)}.`,
  };
}
