import type { ReactNode } from "react";
import { ArrowDown, ArrowUp, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/core/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * One meter, ability or trigger in the DM's list: turn it on or off (R6),
 * move it, edit it or delete it (R1). An add-on's own mechanic names the
 * add-on, and while it's on can be edited but not deleted or switched off
 * (add-on base R5).
 */
export function MechanicRow({
  title,
  detail,
  children,
  enabled,
  first,
  last,
  onToggle,
  onMove,
  onEdit,
  onDelete,
  owner,
  locked = false,
}: {
  title: string;
  detail?: string;
  children?: ReactNode;
  enabled: boolean;
  first: boolean;
  last: boolean;
  onToggle: () => void;
  onMove: (dir: -1 | 1) => void;
  /** Absent when the editor can't change this row, such as an add-on's turn-start save (0098). */
  onEdit?: () => void;
  onDelete: () => void;
  /** The add-on this came from. */
  owner?: string;
  /** The owning add-on is on. */
  locked?: boolean;
}) {
  return (
    <li
      className={cn("space-y-2 border-t border-border py-3", !enabled && "opacity-60")}
    >
      <div className="flex flex-wrap items-center gap-2">
        <div className="min-w-[min(100%,16rem)] flex-1">
          <p className="font-medium">{title}</p>
          {detail && <p className="text-sm text-muted-foreground">{detail}</p>}
          {owner && <p className="text-xs text-primary">From {owner}</p>}
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            role="switch"
            aria-checked={enabled}
            aria-label={`Show ${title} to players`}
            disabled={locked}
            onClick={onToggle}
            className={cn(
              "min-h-11 border px-3 text-sm font-medium",
              enabled
                ? "border-success text-success"
                : "border-border text-muted-foreground",
            )}
          >
            {enabled ? "On" : "Off"}
          </button>
          <div className="flex">
            <Button
              variant="ghost"
              size="icon"
              className="size-11"
              aria-label={`Move ${title} up`}
              disabled={first}
              onClick={() => onMove(-1)}
            >
              <ArrowUp className="size-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="size-11"
              aria-label={`Move ${title} down`}
              disabled={last}
              onClick={() => onMove(1)}
            >
              <ArrowDown className="size-4" />
            </Button>
            {onEdit && (
              <Button
                variant="ghost"
                size="icon"
                className="size-11"
                aria-label={`Edit ${title}`}
                onClick={onEdit}
              >
                <Pencil className="size-4" />
              </Button>
            )}
            {!locked && (
              <Button
                variant="ghost"
                size="icon"
                className="size-11 hover:text-destructive"
                aria-label={`Delete ${title}`}
                onClick={onDelete}
              >
                <Trash2 className="size-4" />
              </Button>
            )}
          </div>
        </div>
      </div>
      {children}
    </li>
  );
}
