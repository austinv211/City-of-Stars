import { useEffect, useState } from "react";
import { useCampaign } from "@/core/context/CampaignContext";
import { DND_COINS, type Currency } from "@/core/lib/currency";
import { asCurrency, loadCampaignCurrency } from "@/core/lib/money";

/**
 * The currency money and prices show in (R12, R13). The open campaign's
 * comes with it, live; another campaign's (a character seen from elsewhere)
 * is loaded once.
 */
export function useCampaignCurrency(campaignId?: string | null): Currency {
  const { campaign } = useCampaign();
  const own = !campaignId || campaignId === campaign?.id;
  const [other, setOther] = useState<Currency | null>(null);

  useEffect(() => {
    if (own || !campaignId) return;
    let live = true;
    loadCampaignCurrency(campaignId)
      .then((c) => {
        if (live) setOther(c);
      })
      .catch(() => {
        if (live) setOther(null);
      });
    return () => {
      live = false;
    };
  }, [own, campaignId]);

  if (own) return asCurrency(campaign?.currency);
  return other ?? DND_COINS;
}
