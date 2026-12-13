import { useState } from "react";
import { Button } from "@/core/components/ui/button";
import { Input } from "@/core/components/ui/input";
import { Card, CardContent } from "@/core/components/ui/card";
import { Separator } from "@/core/components/ui/separator";
import { InventoryPanel } from "../InventoryPanel";
import { pactWeaponItems } from "../../lib/weaponAttacks";
import type { useSheetRules } from "../../hooks/useSheetRules";
import type {
  AbilityScores,
  CharacterInventoryItem,
  CharacterWithScores,
} from "../../types/character.types";

/** Currency (editable) and the inventory. */
export function InventoryCard({
  character,
  inventory,
  final,
  rules,
  canEdit,
  onSaveCurrency,
  onRefreshInventory,
}: {
  character: CharacterWithScores;
  inventory: CharacterInventoryItem[];
  final: AbilityScores;
  rules: ReturnType<typeof useSheetRules>;
  canEdit: boolean;
  onSaveCurrency: (dollars: number) => Promise<void>;
  onRefreshInventory: () => void;
}) {
  const [currency, setCurrency] = useState(character.currency_dollars);
  const [editingCurrency, setEditingCurrency] = useState(false);
  const [currencyDraft, setCurrencyDraft] = useState(
    String(character.currency_dollars),
  );

  async function saveCurrency() {
    const val = Math.max(0, parseInt(currencyDraft, 10) || 0);
    await onSaveCurrency(val);
    setCurrency(val);
    setEditingCurrency(false);
  }

  return (
    <Card>
      <CardContent className="space-y-4 pt-6">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Currency
          </h4>
          {canEdit && !editingCurrency && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setCurrencyDraft(String(currency));
                setEditingCurrency(true);
              }}
            >
              Edit
            </Button>
          )}
        </div>
        {editingCurrency ? (
          <div className="flex items-center gap-2">
            <span className="text-lg font-bold text-success">$</span>
            <Input
              type="number"
              min={0}
              value={currencyDraft}
              onChange={(e) => setCurrencyDraft(e.target.value)}
              className="h-8 w-32 text-sm"
              // eslint-disable-next-line jsx-a11y/no-autofocus -- shown only after the player clicks to edit, so focus belongs here
              autoFocus
              onKeyDown={(e) => {
                if (e.key === "Enter") void saveCurrency();
                if (e.key === "Escape") setEditingCurrency(false);
              }}
            />
            <Button size="sm" onClick={() => void saveCurrency()}>
              Save
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setEditingCurrency(false)}
            >
              Cancel
            </Button>
          </div>
        ) : (
          <p className="text-2xl font-bold text-success">
            ${currency.toLocaleString()}
          </p>
        )}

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
