import { useState } from "react";
import { Gem, Package, Plus } from "lucide-react";
import { Button } from "@/core/components/ui/button";
import { useCampaign } from "@/core/context/CampaignContext";
import { carryingCapacity } from "../data/rules2024";
import { useInventoryActions } from "../hooks/useInventoryActions";
import type { EquipmentEntry } from "../lib/equipmentCatalog";
import type { CharacterInventoryItem } from "../types/character.types";
import { AddItemDialog } from "./AddItemDialog";
import { InventoryRow } from "./InventoryRow";

const ATTUNEMENT_LIMIT = 3;

interface Props {
  characterId: string;
  items: CharacterInventoryItem[];
  onRefresh: () => void;
  strengthScore?: number;
  size?: string;
  /** 2024 SRD equipment to search (decision 0012). */
  catalog: readonly EquipmentEntry[];
  /** Item ids that can be the pact weapon; null without Pact of the Blade. */
  pactItems?: ReadonlySet<string> | null;
}

export function InventoryPanel({
  characterId,
  items,
  onRefresh,
  strengthScore = 10,
  size = "Medium",
  catalog,
  pactItems = null,
}: Props) {
  const { campaign } = useCampaign();
  const [open, setOpen] = useState(false);
  const actions = useInventoryActions(characterId, campaign?.id, onRefresh);

  const attunedCount = items.filter((i) => i.is_attuned).length;
  const totalWeight = items.reduce((sum, i) => sum + (i.weight ?? 0) * i.quantity, 0);
  const capacity = carryingCapacity(strengthScore, size);
  const overEncumbered = totalWeight > capacity;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Inventory
        </h4>
        <Button variant="ghost" size="sm" onClick={() => setOpen(true)}>
          <Plus className="mr-1 h-3 w-3" />
          Add
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
        <span className="flex items-center gap-1.5 text-muted-foreground">
          <Gem className="h-3 w-3 text-secondary" />
          Attunement{" "}
          <span
            className={`font-semibold ${attunedCount >= ATTUNEMENT_LIMIT ? "text-secondary" : "text-foreground"}`}
          >
            {attunedCount}/{ATTUNEMENT_LIMIT}
          </span>
        </span>
        <span className="text-muted-foreground">
          Carry{" "}
          <span
            className={`font-semibold ${overEncumbered ? "text-destructive" : "text-foreground"}`}
          >
            {totalWeight % 1 === 0 ? totalWeight : totalWeight.toFixed(1)}
          </span>
          /{capacity} lb
          {overEncumbered && (
            <span className="text-destructive"> · over capacity (Speed ≤ 5 ft)</span>
          )}
        </span>
      </div>

      {items.length === 0 ? (
        <div className="flex flex-col items-center gap-2 py-6 text-muted-foreground">
          <Package className="h-8 w-8 opacity-40" />
          <p className="text-xs">No items yet</p>
        </div>
      ) : (
        <div className="space-y-1">
          {items.map((item) => (
            <InventoryRow
              key={item.id}
              item={item}
              canEdit
              attuneFull={attunedCount >= ATTUNEMENT_LIMIT}
              onToggleEquipped={() => void actions.toggleEquipped(item)}
              onToggleAttuned={() => void actions.toggleAttuned(item)}
              onRemove={() => void actions.removeItem(item.id)}
              onTogglePact={
                pactItems?.has(item.id)
                  ? () => void actions.togglePact(item)
                  : undefined
              }
            />
          ))}
        </div>
      )}

      <AddItemDialog
        open={open}
        onOpenChange={setOpen}
        catalog={catalog}
        campaignId={campaign?.id}
        saving={actions.saving}
        onAdd={(item) => void actions.addItem(item).then(() => setOpen(false))}
      />
    </div>
  );
}
