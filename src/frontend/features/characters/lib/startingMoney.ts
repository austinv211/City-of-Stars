import { startingMoney, type Currency, type Wallet } from "@/core/lib/currency";
import type { BuiltCharacter } from "@/lib/ruleset/types";

/** The ruleset's name for coins in starting equipment. */
const GOLD = "gp";

/**
 * Starting equipment split into money and items (R15): every `gp` grant from
 * the class and background options becomes money in the campaign's
 * currency; everything else is an item with its total count.
 */
export function startingKit(
  equipment: BuiltCharacter["equipment"],
  currency: Currency,
): { wallet: Wallet; items: Map<string, number> } {
  let gold = 0;
  const items = new Map<string, number>();
  for (const { value, amount } of equipment) {
    if (value === GOLD) gold += amount;
    else items.set(value, (items.get(value) ?? 0) + amount);
  }
  return { wallet: startingMoney(gold, currency), items };
}
