import { useCampaign } from "./CampaignContext";
import { CurrencyContext } from "./currency";
import { asCurrency } from "@/core/lib/money";

/** Gives everything under it the open campaign's currency. */
export function CampaignCurrencyProvider({ children }: { children: React.ReactNode }) {
  const { campaign } = useCampaign();
  return (
    <CurrencyContext.Provider value={asCurrency(campaign?.currency)}>
      {children}
    </CurrencyContext.Provider>
  );
}
