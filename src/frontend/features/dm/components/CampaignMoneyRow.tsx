import { Coins } from "lucide-react";
import { Button } from "@/core/components/ui/button";
import type { Currency } from "@/core/lib/currency";
import { ChangeCurrencyDialog } from "./ChangeCurrencyDialog";
import { useCampaignMoney } from "../hooks/useCampaignMoney";
import { currencySummary } from "../lib/campaignSetup";

/**
 * The campaign's money in its settings (R19). Only its creator can change
 * it, because the change converts every character's wallet.
 */
export function CampaignMoneyRow({
  campaignId,
  currency,
  canChange,
  onChanged,
}: {
  campaignId: string;
  currency: Currency;
  canChange: boolean;
  onChanged: () => Promise<void>;
}) {
  const money = useCampaignMoney(campaignId, onChanged);
  return (
    <div className="flex flex-wrap items-center gap-3 text-sm">
      <Coins aria-hidden="true" className="size-4 text-secondary" />
      <span className="text-muted-foreground">Money</span>
      <span className="font-medium">{currencySummary(currency)}</span>
      {canChange && (
        <Button variant="outline" size="sm" onClick={() => void money.open()}>
          Change money
        </Button>
      )}
      {money.wallets && (
        <ChangeCurrencyDialog
          open
          onOpenChange={(o) => {
            if (!o) money.close();
          }}
          from={currency}
          wallets={money.wallets}
          onConfirm={money.change}
        />
      )}
    </div>
  );
}
