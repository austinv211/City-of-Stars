import { Card, CardContent } from "@/core/components/ui/card";
import { Separator } from "@/core/components/ui/separator";
import { useCampaignCurrency } from "@/core/hooks/useCampaignCurrency";
import type { Wallet } from "@/core/lib/currency";
import { InventoryPanel } from "../InventoryPanel";
import { MoneyCard } from "./MoneyCard";
import { pactWeaponItems } from "../../lib/weaponAttacks";
import type { useSheetRules } from "../../hooks/useSheetRules";
import type {
  AbilityScores,
  CharacterInventoryItem,
  CharacterWithScores,
} from "../../types/character.types";

/** Money in the campaign's currency, and the inventory. */
export function InventoryCard({
  character,
  inventory,
  final,
  rules,
  canChangeMoney,
  onSaveMoney,
  onRefreshInventory,
}: {
  character: CharacterWithScores;
  inventory: CharacterInventoryItem[];
  final: AbilityScores;
  rules: ReturnType<typeof useSheetRules>;
  /** The owner and the DM, edit mode or not (decision 0044). */
  canChangeMoney: boolean;
  onSaveMoney: (expected: Wallet, next: Wallet) => Promise<void>;
  onRefreshInventory: () => void;
}) {
  const currency = useCampaignCurrency(character.campaign_id);

  return (
    <Card>
      <CardContent className="space-y-4 pt-6">
        <MoneyCard
          wallet={character.money}
          currency={currency}
          canEdit={canChangeMoney}
          onSave={onSaveMoney}
        />

        <Separator />

        <InventoryPanel
          characterId={character.id}
          items={inventory}
          onRefresh={onRefreshInventory}
          strengthScore={final.strength}
          size={character.size}
          catalog={rules.catalog}
          pactItems={pactWeaponItems(inventory, rules.weapons, rules.effects)}
        />
      </CardContent>
    </Card>
  );
}
