import { useState } from "react";
import type { Currency } from "@/core/lib/currency";
import { asWallet } from "@/core/lib/money";
import { supabase } from "@/lib/supabase";
import type { Json } from "@/types/database";
import type { NamedWallet } from "../components/ChangeCurrencyDialog";

async function loadWallets(campaignId: string): Promise<NamedWallet[]> {
  const { data, error } = await supabase
    .from("characters")
    .select("name, money")
    .eq("campaign_id", campaignId)
    .order("name")
    .overrideTypes<{ name: string; money: Json }[], { merge: false }>();
  if (error) throw error;
  return data.map((c) => ({ name: c.name, money: asWallet(c.money) }));
}

/**
 * Changing a campaign's money (R19): the wallets to preview, loaded when the
 * dialog opens, and the one call that converts them all.
 */
export function useCampaignMoney(campaignId: string, onChanged: () => Promise<void>) {
  const [wallets, setWallets] = useState<NamedWallet[] | null>(null);
  return {
    wallets,
    open: async () => setWallets(await loadWallets(campaignId)),
    close: () => setWallets(null),
    change: async (to: Currency) => {
      const { error } = await supabase.rpc("change_campaign_currency", {
        p_campaign_id: campaignId,
        p_currency: to as unknown as Json,
      });
      if (error) throw error;
      setWallets(null);
      await onChanged();
    },
  };
}
