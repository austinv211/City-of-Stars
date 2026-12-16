import { createContext, useCallback, useContext } from "react";
import { DND_COINS, formatPrices, type Currency } from "@/core/lib/currency";

/**
 * The open campaign's currency, for showing rules prices (R13). Outside a
 * campaign, and in isolated component tests, prices stay as the rules wrote
 * them. Provided by CampaignCurrencyProvider.
 */
export const CurrencyContext = createContext<Currency>(DND_COINS);

/** Rules text with its prices in the open campaign's currency. */
export function usePrices(): (text: string) => string {
  const currency = useContext(CurrencyContext);
  return useCallback((text: string) => formatPrices(text, currency), [currency]);
}
