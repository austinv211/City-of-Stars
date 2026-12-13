import { Gem, Swords, Trash2 } from "lucide-react";
import { Badge } from "@/core/components/ui/badge";
import { Button } from "@/core/components/ui/button";
import { cn } from "@/lib/utils";
import type { CharacterInventoryItem } from "../types/character.types";

interface Props {
  item: CharacterInventoryItem;
  /** No free attunement slot, so this item can't be attuned now. */
  attuneFull: boolean;
  canEdit: boolean;
  onToggleEquipped: () => void;
  onToggleAttuned: () => void;
  onRemove: () => void;
  /** Given when this weapon can be the pact weapon (decision 0021). */
  onTogglePact?: () => void;
}

/** Phones get 44px targets; desktop keeps the compact row. */
const TAP = "flex h-11 w-11 shrink-0 items-center justify-center sm:h-7 sm:w-7";

export function InventoryRow({
  item,
  attuneFull,
  canEdit,
  onToggleEquipped,
  onToggleAttuned,
  onRemove,
  onTogglePact,
}: Props) {
  const attuneLabel = item.is_attuned
    ? `Attuned: ${item.item_name}`
    : `Attune ${item.item_name}${attuneFull ? " (all 3 slots used)" : ""}`;
  return (
    <div className="flex items-center gap-1 rounded-md px-1 py-1 hover:bg-muted/50 sm:gap-2 sm:px-3">
      <button
        type="button"
        role="switch"
        aria-checked={item.is_equipped}
        aria-label={`Equipped: ${item.item_name}`}
        disabled={!canEdit}
        onClick={onToggleEquipped}
        className={cn(TAP, "rounded-md")}
      >
        <span
          className={cn(
            "h-3 w-3 rounded-full border",
            item.is_equipped ? "border-primary bg-primary" : "border-muted-foreground",
          )}
        />
      </button>
      <div className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium">{item.item_name}</span>
        {item.description && (
          <span className="block truncate text-xs text-muted-foreground">
            {item.description}
          </span>
        )}
      </div>
      <Badge variant="outline" className="shrink-0 text-xs">
        ×{item.quantity}
      </Badge>
      {item.weight != null && (
        <span className="shrink-0 text-xs text-muted-foreground">{item.weight} lb</span>
      )}
      {onTogglePact && (
        <PactSwitch item={item} canEdit={canEdit} onToggle={onTogglePact} />
      )}
      <button
        type="button"
        aria-label={attuneLabel}
        aria-pressed={item.is_attuned}
        title={attuneLabel}
        disabled={!canEdit || (!item.is_attuned && attuneFull)}
        onClick={onToggleAttuned}
        className={cn(
          TAP,
          "rounded transition-colors disabled:cursor-not-allowed disabled:opacity-30",
          item.is_attuned
            ? "text-secondary hover:text-secondary/70"
            : "text-muted-foreground/40 hover:text-secondary",
        )}
      >
        <Gem className="h-3.5 w-3.5" />
      </button>
      {canEdit && (
        <Button
          variant="ghost"
          size="icon"
          aria-label={`Remove ${item.item_name}`}
          className={cn(TAP, "text-muted-foreground hover:text-destructive")}
          onClick={onRemove}
        >
          <Trash2 className="h-3 w-3" />
        </Button>
      )}
    </div>
  );
}

function PactSwitch({
  item,
  canEdit,
  onToggle,
}: {
  item: CharacterInventoryItem;
  canEdit: boolean;
  onToggle: () => void;
}) {
  const label = `Pact weapon: ${item.item_name}`;
  return (
    <button
      type="button"
      role="switch"
      aria-checked={item.is_pact_weapon}
      aria-label={label}
      title={label}
      disabled={!canEdit}
      onClick={onToggle}
      className={cn(
        TAP,
        "rounded transition-colors",
        item.is_pact_weapon
          ? "text-primary hover:text-primary/70"
          : "text-muted-foreground/40 hover:text-primary",
      )}
    >
      <Swords className="h-3.5 w-3.5" />
    </button>
  );
}
