import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/core/components/ui/button";
import { formatModifier } from "@/lib/abilityScore";
import type { CustomMonster } from "../../lib/customMonster";

/** The library's monsters matching the filter, each with Add and Remove. */
export function LibraryList({
  monsters,
  emptyLibrary,
  onAdd,
  onRemove,
}: {
  monsters: CustomMonster[];
  emptyLibrary: boolean;
  onAdd: (m: CustomMonster) => void;
  onRemove: (id: string) => void;
}) {
  if (monsters.length === 0) {
    return (
      <p className="py-6 text-center text-xs text-muted-foreground">
        {emptyLibrary
          ? "No monsters saved yet. Search D&D 5e to add monsters to your library."
          : "No matches"}
      </p>
    );
  }
  return (
    <div className="max-h-56 divide-y overflow-y-auto rounded-md border">
      {monsters.map((m) => (
        <div
          key={m.id}
          className="flex items-center justify-between px-3 py-2 hover:bg-muted/50"
        >
          <div>
            <span className="text-sm font-medium">{m.name}</span>
            <span className="ml-2 text-xs text-muted-foreground">
              HP {m.hp} · AC {m.ac}
              {m.default_initiative !== 0 &&
                ` · Init ${formatModifier(m.default_initiative)}`}
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <Button
              size="sm"
              variant="ghost"
              className="h-7 text-xs"
              aria-label={`Add ${m.name} to the encounter`}
              onClick={() => onAdd(m)}
            >
              <Plus className="mr-1 h-3 w-3" />
              Add
            </Button>
            <Button
              size="icon"
              variant="ghost"
              className="h-7 w-7 text-muted-foreground hover:text-destructive"
              aria-label={`Remove ${m.name} from the library`}
              title="Remove from library"
              onClick={() => onRemove(m.id)}
            >
              <Trash2 className="h-3 w-3" />
            </Button>
          </div>
        </div>
      ))}
    </div>
  );
}
